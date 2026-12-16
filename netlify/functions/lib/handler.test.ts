import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createHandler, type Deps } from "./handler.ts";
import { createRateLimiter } from "./ratelimit.ts";

let fakeKey = "";
beforeAll(() => {
  fakeKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({
    type: "pkcs8",
    format: "pem",
  }) as string;
});

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

function setup(over: Partial<Deps> = {}, sheetsStatus = 200) {
  const fetchMock = vi.fn(async (url: string | URL | Request) =>
    String(url).includes("oauth2")
      ? ok({ access_token: "tok" })
      : new Response("{}", { status: sheetsStatus }),
  );
  const deps: Deps = {
    fetch: fetchMock as unknown as typeof fetch,
    env: {
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "sa@example.iam.gserviceaccount.com",
      GOOGLE_PRIVATE_KEY: fakeKey.replace(/\n/g, "\\n"),
      WAITLIST_SHEET_ID: "sheet123",
      NETLIFY_SITE_NAME: "my-site",
    },
    now: () => Date.UTC(2026, 11, 15, 12, 0, 0),
    limiter: createRateLimiter(5, 600_000, () => 0),
    ...over,
  };
  return { fetchMock, handler: createHandler(deps) };
}

function post(body: unknown, headers: Record<string, string> = {}, raw?: string) {
  return new Request("https://synthecene.ai/.netlify/functions/waitlist", {
    method: "POST",
    headers: {
      origin: "https://synthecene.ai",
      "content-type": "application/json",
      "x-nf-client-connection-ip": "1.2.3.4",
      ...headers,
    },
    body: raw ?? JSON.stringify(body),
  });
}
const good = { email: "A@B.co", website: "", source: "/products" };

afterEach(() => vi.restoreAllMocks());

describe("waitlist handler", () => {
  it("rejects GET with 405", async () => {
    const { handler } = setup();
    const r = await handler(new Request("https://synthecene.ai/x", { method: "GET" }));
    expect(r.status).toBe(405);
  });

  it("returns 400 with ok:false for an invalid email", async () => {
    const { handler, fetchMock } = setup();
    const r = await handler(post({ ...good, email: "a@b" }));
    expect(r.status).toBe(400);
    expect((await r.json()).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects the formula-injection email with 400", async () => {
    const { handler, fetchMock } = setup();
    const r = await handler(post({ ...good, email: '=HYPERLINK("http://x")@evil.example' }));
    expect(r.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 413 for an oversize body, also without Content-Length", async () => {
    const { handler } = setup();
    const big = JSON.stringify({ ...good, email: "a".repeat(2000) });
    expect((await handler(post(null, {}, big))).status).toBe(413);
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(big));
        c.close();
      },
    });
    const req = new Request("https://synthecene.ai/x", {
      method: "POST",
      headers: { origin: "https://synthecene.ai", "content-type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);
    expect(req.headers.get("content-length")).toBeNull();
    expect((await handler(req)).status).toBe(413);
  });

  it("returns 400 for wrong content type, bad JSON and non-string fields", async () => {
    const { handler } = setup();
    expect((await handler(post(good, { "content-type": "text/plain" }))).status).toBe(400);
    expect((await handler(post(null, {}, "{nope"))).status).toBe(400);
    expect((await handler(post({ ...good, email: 5 }))).status).toBe(400);
    expect((await handler(post({ ...good, website: null }))).status).toBe(400);
    expect((await handler(post({ email: "a@b.co" }))).status).toBe(400);
  });

  it("returns 403 for missing or bad Origin", async () => {
    const { handler } = setup();
    const noOrigin = new Request("https://synthecene.ai/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(good),
    });
    expect((await handler(noOrigin)).status).toBe(403);
    expect((await handler(post(good, { origin: "https://evil.example" }))).status).toBe(403);
  });

  it("accepts a deploy preview of this site and rejects another site's", async () => {
    const { handler } = setup();
    const mine = "https://deploy-preview-7--my-site.netlify.app";
    expect((await handler(post(good, { origin: mine }))).status).toBe(200);
    const other = "https://deploy-preview-7--other-site.netlify.app";
    expect((await handler(post(good, { origin: other }))).status).toBe(403);
  });

  it("returns 429 on the sixth request from one IP", async () => {
    const { handler } = setup();
    for (let i = 0; i < 5; i++) expect((await handler(post(good))).status).toBe(200);
    expect((await handler(post(good))).status).toBe(429);
    expect((await handler(post(good, { "x-nf-client-connection-ip": "9.9.9.9" }))).status).toBe(200);
  });

  it("answers a filled honeypot with 200 and no Sheets call", async () => {
    const { handler, fetchMock } = setup();
    const r = await handler(post({ ...good, website: "http://spam" }));
    expect(r.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("makes one append with the right parameters and row", async () => {
    const { handler, fetchMock } = setup();
    const r = await handler(post({ email: " A@B.co ", website: "", source: "/elsewhere" }));
    expect(r.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2); // token + one append
    const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    const u = new URL(url);
    expect(decodeURIComponent(u.pathname)).toBe("/v4/spreadsheets/sheet123/values/Waitlist!A:C:append");
    expect(u.searchParams.get("valueInputOption")).toBe("RAW");
    expect(u.searchParams.get("insertDataOption")).toBe("INSERT_ROWS");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
    expect(JSON.parse(init.body as string)).toEqual({
      values: [["2026-12-15T12:00:00.000Z", "a@b.co", "unknown"]],
    });
    const tokenBody = new URLSearchParams((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    const claims = JSON.parse(Buffer.from(tokenBody.get("assertion")!.split(".")[1]!, "base64url").toString());
    expect(claims.scope).toBe("https://www.googleapis.com/auth/spreadsheets");
  });

  it("returns 502 on Sheets failure and leaks neither email nor key", async () => {
    const spies = [
      vi.spyOn(console, "log").mockImplementation(() => {}),
      vi.spyOn(console, "error").mockImplementation(() => {}),
      vi.spyOn(console, "warn").mockImplementation(() => {}),
    ];
    const email = "leaky.person@example.com";
    const { handler } = setup({}, 500);
    const r = await handler(post({ ...good, email }));
    expect(r.status).toBe(502);
    const text = await r.text();
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    for (const out of [text, logged]) {
      expect(out).not.toContain(email);
      expect(out).not.toContain("PRIVATE KEY");
      expect(out).not.toContain(fakeKey.slice(40, 80).replace(/\n/g, "\\n"));
    }
    expect(logged).toContain("sheets_error");
    expect(logged).toContain("500");
  });

  it("does not log an error whose text holds the key and email", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const email = "x.y@example.com";
    const throwing = vi.fn(async () => {
      throw new Error(`boom ${fakeKey} ${email}`);
    });
    const { handler } = setup({ fetch: throwing as unknown as typeof fetch });
    const r = await handler(post({ ...good, email }));
    expect(r.status).toBe(502);
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).not.toContain(email);
    expect(logged).not.toContain("PRIVATE KEY");
    expect(logged).toContain("sheets_error");
  });
  it("gives each Google call a timeout signal, and answers 502 when one times out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { handler, fetchMock } = setup();
    expect((await handler(post(good))).status).toBe(200);
    for (const call of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect(call[1].signal).toBeInstanceOf(AbortSignal);
    }
    const timeout = vi.fn(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const slow = setup({ fetch: timeout as unknown as typeof fetch });
    expect((await slow.handler(post(good))).status).toBe(502);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain('"timeout"');
  });
});
