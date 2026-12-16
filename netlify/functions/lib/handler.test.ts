import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createHandler, type Deps } from "./handler.ts";
import { createRateLimiter } from "./ratelimit.ts";
import { appendRow, MAX_ROWS, OVERALL_BUDGET_MS, resetTokenCache } from "./sheets.ts";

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

    it("reads the whole of column A", async () => {
      const { handler, fetchMock } = setup();
      await handler(post(good));
      const read = String(fetchMock.mock.calls[1]![0]);
      expect(decodeURIComponent(read)).toContain("Waitlist!A:A"); // the column, not a fixed range past a small grid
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

    it("retries once with a new token when Google refuses the cached one with 401, and stores the row once", async () => {
      let reads = 0;
      const inner = setup().fetchMock;
      const flaky = vi.fn(async (url: string | URL | Request) => {
        const u = String(url);
        if (!u.includes("oauth2") && !u.includes(":append") && reads++ === 0) return new Response("{}", { status: 401 });
        return inner(url);
      });
      const { handler } = setup({ fetch: flaky as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(200); // the 401 is retried inside the same request
      const calls = flaky.mock.calls.map((c) => String(c[0]));
      expect(calls.filter((u) => u.includes("oauth2")).length).toBe(2); // the 401 emptied the cache
      expect(calls.filter((u) => u.includes(":append")).length).toBe(1); // stored once, not twice
    });

    it("gives up with 502 after a second 401 and does not try a third time", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const always401 = vi.fn(async (url: string | URL | Request) =>
        String(url).includes("oauth2") ? ok({ access_token: "tok", expires_in: 3600 }) : new Response("{}", { status: 401 }),
      );
      const { handler } = setup({ fetch: always401 as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(502);
      const calls = always401.mock.calls.map((c) => String(c[0]));
      expect(calls.filter((u) => u.includes("oauth2")).length).toBe(2);
      expect(calls.filter((u) => u.includes(":append")).length).toBe(0);
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain("401");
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

  describe("row cap against a model of the Sheets read", () => {
    /**
     * A model of Google's documented behaviour for `values.get` on a column range: it answers the cells of the requested
     * range up to the last non-empty one (trailing empty rows are left out), an empty cell inside is `[]`, and a range
     * with no data has no `values` at all. `column` holds the sheet's column A, "" for an empty cell.
     */
    function sheetWith(column: string[]) {
      const appended: unknown[] = [];
      const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const u = decodeURIComponent(String(url));
        if (u.includes("oauth2")) return ok({ access_token: "tok", expires_in: 3600 });
        if (u.includes(":append")) {
          appended.push(JSON.parse(init!.body as string));
          return new Response("{}", { status: 200 });
        }
        expect(u, "the read must ask for the whole of column A").toContain("Waitlist!A:A");
        const cells = column;
        let last = cells.length;
        while (last > 0 && cells[last - 1] === "") last--;
        const values = cells.slice(0, last).map((c) => (c === "" ? [] : [c]));
        return new Response(JSON.stringify(values.length ? { range: "Waitlist!A1:A" + cells.length, values } : { range: "Waitlist!A1:A" + cells.length }), { status: 200 });
      });
      return { fetchMock, appended, handler: setup({ fetch: fetchMock as unknown as typeof fetch }).handler };
    }
    const rows = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? "time" : `r${i}`));

    it.each([
      ["an empty tab (no values at all)", [], 200],
      ["a header only", rows(1), 200],
      ["999 rows", rows(999), 200],
      ["exactly 1000 rows: the last sign-up still fits", rows(1000), 200],
      ["1001 rows: full", rows(1001), 503],
      ["5000 rows: full", rows(5000), 503],
    ] as [string, string[], number][])("%s", async (_name, column, status) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { handler, appended } = sheetWith(column);
      expect((await handler(post(good))).status).toBe(status);
      expect(appended.length).toBe(status === 200 ? 1 : 0);
    });

    it("counts empty cells inside the range and ignores empty rows after the last one", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const gaps = rows(1001).map((c, i) => (i > 0 && i < 1000 && i % 2 === 0 ? "" : c)); // half empty inside, the last cell filled: still 1001 rows long
      expect((await sheetWith(gaps).handler(post(good))).status).toBe(503);
      const trailing = [...rows(10), ...Array.from({ length: 2000 }, () => "")]; // 10 rows then blanks
      expect((await sheetWith(trailing).handler(post(good, { "x-nf-client-connection-ip": "5.6.7.8" }))).status).toBe(200);
    });
  });

  describe("one retry after a 401", () => {
    const urls = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map((c) => String(c[0]));
    const count = (f: ReturnType<typeof vi.fn>, part: string) => urls(f).filter((u) => u.includes(part)).length;
    /** A Google that answers `statuses[n]` to the n-th call that is not the token endpoint (200 when the list runs out). */
    function google(statuses: number[], tokenStatuses: number[] = []) {
      let sheets = 0;
      let tokens = 0;
      return vi.fn(async (url: string | URL | Request) => {
        const u = String(url);
        if (u.includes("oauth2")) {
          const st = tokenStatuses[tokens++] ?? 200;
          return st === 200 ? ok({ access_token: "tok" + tokens, expires_in: 3600 }) : new Response("{}", { status: st });
        }
        const st = statuses[sheets++] ?? 200;
        if (st !== 200) return new Response("{}", { status: st });
        return u.includes(":append") ? new Response("{}") : new Response(JSON.stringify({ values: [["time"]] }));
      });
    }

    it("stores the row once when the append itself is refused with 401 the first time", async () => {
      const g = google([200, 401]); // the count read passes, the append is refused, then everything passes
      const { handler } = setup({ fetch: g as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(200);
      expect(count(g, "oauth2")).toBe(2); // a new token for the retry
      expect(count(g, ":append")).toBe(2); // the refused append, then the one that stored the row (the 401 stored nothing)
    });

    it("tries once more after a 401 from the token endpoint, and then answers 502", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const g = google([], [401, 401, 401]);
      const { handler } = setup({ fetch: g as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(502);
      expect(count(g, "oauth2")).toBe(2); // two attempts, never three
      expect(count(g, "sheets.googleapis.com")).toBe(0);
    });

    it("does not retry any other error: a 500 on the read is one token and one read", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const g = google([500]);
      const { handler } = setup({ fetch: g as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(502);
      expect(count(g, "oauth2")).toBe(1);
      expect(count(g, "sheets.googleapis.com")).toBe(1);
    });

    it("does not retry a full list", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const g = vi.fn(async (url: string | URL | Request) =>
        String(url).includes("oauth2")
          ? ok({ access_token: "tok", expires_in: 3600 })
          : new Response(JSON.stringify({ values: Array.from({ length: MAX_ROWS + 1 }, () => ["x"]) })),
      );
      const { handler } = setup({ fetch: g as unknown as typeof fetch });
      expect((await handler(post(good))).status).toBe(503);
      expect(count(g, "oauth2")).toBe(1);
    });
  });

  describe("the shared time budget of one sign-up", () => {
    const env = () => ({
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "sa@example.iam.gserviceaccount.com",
      GOOGLE_PRIVATE_KEY: fakeKey,
      WAITLIST_SHEET_ID: "sheet123",
    });
    const row: [string, string, string] = ["t", "a@b.co", "/products"];
    /** A Google whose every call takes `ms` of the clock; the read answers 401 the first time. */
    function slowGoogle(ms: number, state: { t: number }) {
      let reads = 0;
      return vi.fn(async (url: string | URL | Request) => {
        const u = String(url);
        state.t += ms;
        if (u.includes("oauth2")) return ok({ access_token: "tok", expires_in: 3600 });
        if (!u.includes(":append") && reads++ === 0) return new Response("{}", { status: 401 });
        return new Response(JSON.stringify({ values: [["time"]] }));
      });
    }

    it("does not start the retry once the budget is used up", async () => {
      const state = { t: 0 };
      const g = slowGoogle(OVERALL_BUDGET_MS / 2 + 100, state); // the token and the read use the whole budget
      await expect(appendRow(g as unknown as typeof fetch, env(), row, 0, () => state.t)).rejects.toMatchObject({ name: "TimeoutError" });
      expect(g.mock.calls.filter((c) => String(c[0]).includes("oauth2")).length).toBe(1); // no second token
    });

    it("still retries a 401 when time is left, and gives every call an abort signal", async () => {
      const state = { t: 0 };
      const g = slowGoogle(1000, state); // token 1 s, read 1 s (401), token, read, append: 5 s in all
      await appendRow(g as unknown as typeof fetch, env(), row, 0, () => state.t);
      expect(g.mock.calls.filter((c) => String(c[0]).includes("oauth2")).length).toBe(2);
      for (const c of g.mock.calls as unknown as [string, RequestInit][]) expect(c[1].signal).toBeInstanceOf(AbortSignal);
    });

    it("never gives a call longer than the time left", async () => {
      const spy = vi.spyOn(AbortSignal, "timeout");
      const state = { t: 0 };
      const g = slowGoogle(2500, state); // token and read take 5 s (401); the retry's token gets the 3 s left, its read 0.5 s, its append none
      await expect(appendRow(g as unknown as typeof fetch, env(), row, 0, () => state.t)).rejects.toMatchObject({ name: "TimeoutError" });
      const asked = spy.mock.calls.map((c) => c[0]);
      expect(asked).toEqual([5000, 5000, 3000, 500]); // each call is capped at 5 s and at the time left; the append is never made
    });
  });

  it("answers 502 and logs timeout when the shared budget runs out", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    let t = 0;
    vi.spyOn(Date, "now").mockImplementation(() => t); // restored by afterEach
    let reads = 0;
    const g = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      t += 5000; // every Google call takes 5 s of the clock
      if (u.includes("oauth2")) return ok({ access_token: "tok", expires_in: 3600 });
      return reads++ === 0 ? new Response("{}", { status: 401 }) : new Response("{}");
    });
    const { handler } = setup({ fetch: g as unknown as typeof fetch });
    expect((await handler(post(good))).status).toBe(502);
    expect(JSON.stringify(spy.mock.calls)).toContain('"timeout"');
    expect(g.mock.calls.filter((c) => String(c[0]).includes("oauth2")).length).toBe(1); // no retry: no time left
  });
});
