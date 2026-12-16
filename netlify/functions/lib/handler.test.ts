import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createHandler, type Deps } from "./handler.ts";
import { createRateLimiter } from "./ratelimit.ts";
import { MAX_ROWS, resetTokenCache } from "./sheets.ts";

let fakeKey = "";
beforeAll(() => {
  fakeKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({
    type: "pkcs8",
    format: "pem",
  }) as string;
});

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

beforeEach(() => resetTokenCache());

/** `rows` is how many rows the sheet already holds (the read of column A answers that many values). */
function setup(over: Partial<Deps> = {}, sheetsStatus = 200, rows = 1) {
  const fetchMock = vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    if (u.includes("oauth2")) return ok({ access_token: "tok", expires_in: 3600 });
    if (u.includes(":append")) return new Response("{}", { status: sheetsStatus });
    return new Response(JSON.stringify({ values: Array.from({ length: rows }, () => ["x"]) }), { status: sheetsStatus });
  });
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
    expect(fetchMock).toHaveBeenCalledTimes(3); // token, the row count, one append
    const [url, init] = fetchMock.mock.calls[2] as unknown as [string, RequestInit];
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

  describe("row cap", () => {
    it("stores a sign-up while the sheet holds exactly the cap", async () => {
      const { handler, fetchMock } = setup({}, 200, MAX_ROWS);
      expect((await handler(post(good))).status).toBe(200);
      expect(fetchMock.mock.calls.some((c) => String(c[0]).includes(":append"))).toBe(true);
    });

    it("answers 503 and stores nothing once the sheet holds more than the cap", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { handler, fetchMock } = setup({}, 200, MAX_ROWS + 1);
      const r = await handler(post(good));
      expect(r.status).toBe(503);
      expect((await r.json()).ok).toBe(false);
      expect(fetchMock.mock.calls.some((c) => String(c[0]).includes(":append"))).toBe(false);
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain("waitlist_full");
    });

    it("reads only as far as one row past the cap", async () => {
      const { handler, fetchMock } = setup();
      await handler(post(good));
      const read = String(fetchMock.mock.calls[1]![0]);
      expect(decodeURIComponent(read)).toContain(`Waitlist!A1:A${MAX_ROWS + 1}`);
    });

    it("answers 502 when the row count cannot be read", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { handler } = setup({}, 403);
      expect((await handler(post(good))).status).toBe(502);
    });
  });

  describe("token cache", () => {
    const tokenCalls = (m: ReturnType<typeof setup>["fetchMock"]) =>
      m.mock.calls.filter((c) => String(c[0]).includes("oauth2")).length;

    it("asks Google for a token once for two sign-ups", async () => {
      const { handler, fetchMock } = setup();
      expect((await handler(post(good))).status).toBe(200);
      expect((await handler(post(good, { "x-nf-client-connection-ip": "5.6.7.8" }))).status).toBe(200);
      expect(tokenCalls(fetchMock)).toBe(1);
    });

    it("asks again when the token is about to expire", async () => {
      let t = Date.UTC(2026, 11, 15, 12, 0, 0);
      const { handler, fetchMock } = setup({ now: () => t });
      await handler(post(good));
      t += 3600_000 - 30_000; // 30 s before expiry: inside the 60 s margin
      await handler(post(good, { "x-nf-client-connection-ip": "5.6.7.8" }));
      expect(tokenCalls(fetchMock)).toBe(2);
    });

    it("asks again after Google refuses the token with 401", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      let reads = 0;
      const inner = setup().fetchMock;
      const flaky = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const u = String(url);
        if (!u.includes("oauth2") && !u.includes(":append") && reads++ === 0) return new Response("{}", { status: 401 });
        return inner(url);
      });
      const { handler } = setup({ fetch: flaky as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(502); // the 401
      expect((await handler(post(good, { "x-nf-client-connection-ip": "5.6.7.8" }))).status).toBe(200);
      const tokens = flaky.mock.calls.filter((c) => String(c[0]).includes("oauth2")).length;
      expect(tokens).toBe(2); // the 401 emptied the cache, so the second sign-up fetched a new token
    });

    it("does not reuse a token for another key", async () => {
      const { handler, fetchMock } = setup();
      await handler(post(good));
      const other = createHandler({
        fetch: fetchMock as unknown as typeof fetch,
        env: {
          GOOGLE_SERVICE_ACCOUNT_EMAIL: "sa2@example.iam.gserviceaccount.com",
          GOOGLE_PRIVATE_KEY: fakeKey.replace(/\n/g, "\\n"),
          WAITLIST_SHEET_ID: "sheet123",
          NETLIFY_SITE_NAME: "my-site",
        },
        now: () => Date.UTC(2026, 11, 15, 12, 0, 0),
        limiter: createRateLimiter(5, 600_000, () => 0),
      });
      await other(post(good));
      expect(tokenCalls(fetchMock)).toBe(2);
    });
  });
});
