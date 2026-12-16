/** Exported only so a test can check that the web app uses the same pattern. */
export const EMAIL_RE =
  /^[a-z0-9][a-z0-9._+-]*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;

export const ALLOWED_SOURCES = ["/products"];

/** Returns the normalised email, or null when it is not acceptable. */
export function validateEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > 254) return null;
  return EMAIL_RE.test(email) ? email : null;
}

export function normaliseSource(raw: string): string {
  return ALLOWED_SOURCES.includes(raw) ? raw : "unknown";
}
