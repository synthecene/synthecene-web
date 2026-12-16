import { isAllowedOrigin } from "./origin.ts";
import { createRateLimiter } from "./ratelimit.ts";
import { json } from "./respond.ts";
import { appendRow, SheetsError, WaitlistFull, type SheetsEnv } from "./sheets.ts";
import { normaliseSource, validateEmail } from "./validate.ts";

const MAX_BODY_BYTES = 1024;

export interface Deps {
  fetch: typeof fetch;
  env: Record<string, string | undefined> & SheetsEnv;
  now: () => number;
  limiter: { allow(key: string): boolean };
}

class TooLarge extends Error {}

async function readLimited(req: Request): Promise<string> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new TooLarge();
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new TooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createHandler(deps: Deps) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== "POST") return json(405, false, "Method not allowed");
    if (!isAllowedOrigin(req.headers.get("origin"), deps.env)) return json(403, false, "Forbidden");
    const ip = req.headers.get("x-nf-client-connection-ip") ?? "unknown";
    if (!deps.limiter.allow(ip)) return json(429, false, "Too many requests");
    if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
      return json(400, false, "Invalid request");
    }

    let text: string;
    try {
      text = await readLimited(req);
    } catch (e) {
      if (e instanceof TooLarge) return json(413, false, "Request too large");
      return json(400, false, "Invalid request");
    }

    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return json(400, false, "Invalid request");
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return json(400, false, "Invalid request");
    }
    const { email, website, source } = body as Record<string, unknown>;
    if (typeof email !== "string" || typeof website !== "string" || typeof source !== "string") {
      return json(400, false, "Invalid request");
    }

    if (website !== "") return json(200, true); // honeypot: pretend success, store nothing
    const clean = validateEmail(email);
    if (!clean) return json(400, false, "Invalid email");

    try {
      await appendRow(deps.fetch, deps.env, [
        new Date(deps.now()).toISOString(),
        clean,
        normaliseSource(source),
      ], deps.now());
    } catch (e) {
      if (e instanceof WaitlistFull) {
        console.error("waitlist_full");
        return json(503, false, "The waitlist is full");
      }
      console.error("sheets_error", e instanceof SheetsError ? e.status : e instanceof DOMException && e.name === "TimeoutError" ? "timeout" : "network");
      return json(502, false, "Could not save. Please try again.");
    }
    return json(200, true);
  };
}

export const defaultDeps = (): Deps => ({
  fetch: globalThis.fetch,
  env: process.env,
  now: Date.now,
  limiter: createRateLimiter(5, 10 * 60 * 1000),
});
