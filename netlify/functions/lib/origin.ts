export const PRODUCTION_ORIGIN = "https://synthecene.ai";

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\\/-]/g, "\\$&");

export function isAllowedOrigin(
  origin: string | null,
  env: Record<string, string | undefined>,
): boolean {
  if (!origin) return false;
  if (origin === PRODUCTION_ORIGIN) return true;
  if (env.NETLIFY_DEV === "true" && origin === "http://localhost:8888") return true;
  const site = env.NETLIFY_SITE_NAME;
  if (site) {
    const re = new RegExp(`^https://deploy-preview-[0-9]+--${escapeRegExp(site)}\\.netlify\\.app$`);
    return re.test(origin);
  }
  return false;
}
