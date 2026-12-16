/** Same rule as netlify/functions/lib/validate.ts (the server is the authority; this only gives early feedback). */
export const EMAIL_PATTERN =
  /^[a-z0-9][a-z0-9._+-]*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const v = normalizeEmail(value);
  return v.length <= 254 && EMAIL_PATTERN.test(v);
}
