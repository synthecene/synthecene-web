import { createSign } from "node:crypto";

export const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
/** Each Google call gets this long; a hung call becomes a 502 instead of holding the function until Netlify cuts it off. */
export const GOOGLE_TIMEOUT_MS = 5000;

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

export async function appendRow(
  fetchFn: typeof fetch,
  env: SheetsEnv,
  row: [string, string, string],
  nowMs: number = Date.now(),
): Promise<void> {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const sheetId = env.WAITLIST_SHEET_ID;
  if (!email || !key || !sheetId) throw new SheetsError(0);

  let assertion: string;
  try {
    assertion = signAssertion(email, key, nowMs);
  } catch {
    throw new SheetsError(0);
  }

  const tokenRes = await fetchFn(TOKEN_URL, {
    method: "POST",
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!tokenRes.ok) throw new SheetsError(tokenRes.status);
  const token = ((await tokenRes.json()) as { access_token?: string }).access_token;
  if (!token) throw new SheetsError(tokenRes.status);

  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}` +
    `/values/${encodeURIComponent("Waitlist!A:C")}:append` +
    `?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  const res = await fetchFn(url, {
    method: "POST",
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ values: [row] }),
  });
  if (!res.ok) throw new SheetsError(res.status);
}
