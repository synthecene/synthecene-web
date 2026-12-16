import { createHash, createSign } from "node:crypto";

export const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
/** Each Google call gets this long; a hung call becomes a 502 instead of holding the function until Netlify cuts it off. */
export const GOOGLE_TIMEOUT_MS = 5000;
/**
 * All the Google calls of one sign-up, the retry after a 401 included, share this budget. Netlify cuts a function off at
 * 10 seconds by default, so the function answers 502 itself, with room to spare, instead of being cut off mid-write.
 */
export const OVERALL_BUDGET_MS = 8000;

/** A timeout signal for one Google call: at most GOOGLE_TIMEOUT_MS, and never past the shared deadline. */
function callSignal(deadlineMs: number, clock: () => number): AbortSignal {
  const left = deadlineMs - clock();
  if (left <= 0) throw new DOMException("The sign-up ran out of time.", "TimeoutError");
  return AbortSignal.timeout(Math.min(GOOGLE_TIMEOUT_MS, left));
}

/** The waitlist stops taking sign-ups once its sheet holds more than this many rows (the header row included): it answers 503. */
export const MAX_ROWS = 1000;
/** A cached Google token is replaced this long before it runs out. */
const TOKEN_SKEW_MS = 60_000;

export interface SheetsEnv {
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_PRIVATE_KEY?: string;
  WAITLIST_SHEET_ID?: string;
}

/** Thrown for any failure; carries only a fixed code and an HTTP status (never message text or secrets). */
export class SheetsError extends Error {
  constructor(readonly status: number) {
    super("sheets_error");
  }
}

/** Thrown when the sheet holds more than MAX_ROWS rows: no further sign-up is stored. */
export class WaitlistFull extends Error {
  constructor() {
    super("waitlist_full");
  }
}

const b64url = (b: Buffer | string): string => Buffer.from(b).toString("base64url");

function signAssertion(email: string, privateKey: string, nowMs: number): string {
  const iat = Math.floor(nowMs / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 }),
  );
  const sig = createSign("RSA-SHA256").update(`${head}.${claims}`).sign(privateKey);
  return `${head}.${claims}.${b64url(sig)}`;
}

interface CachedToken {
  id: string;
  token: string;
  expiresAtMs: number;
}
let cached: CachedToken | undefined;

/** Forgets the cached token (a test hook; also used when Google refuses it). */
export function resetTokenCache(): void {
  cached = undefined;
}

async function getToken(
  fetchFn: typeof fetch,
  email: string,
  key: string,
  nowMs: number,
  deadlineMs: number,
  clock: () => number,
): Promise<string> {
  // The id is a hash, so the key itself is not kept in a second place; a new key or account misses the cache.
  const id = createHash("sha256").update(`${email}\n${key}`).digest("hex");
  if (cached && cached.id === id && nowMs < cached.expiresAtMs - TOKEN_SKEW_MS) return cached.token;

  let assertion: string;
  try {
    assertion = signAssertion(email, key, nowMs);
  } catch {
    throw new SheetsError(0);
  }
  const tokenRes = await fetchFn(TOKEN_URL, {
    method: "POST",
    signal: callSignal(deadlineMs, clock),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!tokenRes.ok) throw new SheetsError(tokenRes.status);
  const body = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new SheetsError(tokenRes.status);
  const lifetime = Number.isFinite(body.expires_in) && body.expires_in! > 0 ? body.expires_in! : 3600;
  cached = { id, token: body.access_token, expiresAtMs: nowMs + lifetime * 1000 };
  return body.access_token;
}

/**
 * Appends one row to the Waitlist tab, unless the sheet holds more than MAX_ROWS rows (then WaitlistFull).
 * When Google answers 401 (a token that was revoked or a key that was rotated while a cached token was in use) the
 * cache is emptied and the whole write is tried once more with a new token; a 401 is never a stored row, so nothing is
 * written twice. All calls share OVERALL_BUDGET_MS; once it is used up the next call is not made (a timeout).
 */
export async function appendRow(
  fetchFn: typeof fetch,
  env: SheetsEnv,
  row: [string, string, string],
  nowMs: number = Date.now(),
  clock: () => number = Date.now,
): Promise<void> {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const sheetId = env.WAITLIST_SHEET_ID;
  if (!email || !key || !sheetId) throw new SheetsError(0);

  const deadlineMs = clock() + OVERALL_BUDGET_MS;
  try {
    await write(fetchFn, email, key, sheetId, row, nowMs, deadlineMs, clock);
  } catch (e) {
    if (!(e instanceof SheetsError) || e.status !== 401) throw e;
    await write(fetchFn, email, key, sheetId, row, nowMs, deadlineMs, clock);
  }
}

async function write(
  fetchFn: typeof fetch,
  email: string,
  key: string,
  sheetId: string,
  row: [string, string, string],
  nowMs: number,
  deadlineMs: number,
  clock: () => number,
): Promise<void> {
  const token = await getToken(fetchFn, email, key, nowMs, deadlineMs, clock);
  const auth = { authorization: `Bearer ${token}` };
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/`;
  const fail = (status: number): SheetsError => {
    if (status === 401) cached = undefined; // Google refused the token: fetch a new one next time
    return new SheetsError(status);
  };

  // The whole of column A is read (not a fixed range, which a new tab's smaller grid might refuse). It cannot grow far
  // past the cap, because past the cap nothing is written.
  const countRes = await fetchFn(`${base}${encodeURIComponent("Waitlist!A:A")}`, {
    signal: callSignal(deadlineMs, clock),
    headers: auth,
  });
  if (!countRes.ok) throw fail(countRes.status);
  const rows = ((await countRes.json()) as { values?: unknown[] }).values;
  if (Array.isArray(rows) && rows.length > MAX_ROWS) throw new WaitlistFull();

  const res = await fetchFn(
    `${base}${encodeURIComponent("Waitlist!A:C")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      signal: callSignal(deadlineMs, clock),
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ values: [row] }),
    },
  );
  if (!res.ok) throw fail(res.status);
}
