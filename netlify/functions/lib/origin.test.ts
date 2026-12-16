import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "./origin.ts";

describe("isAllowedOrigin", () => {
  const env = { NETLIFY_SITE_NAME: "my-site" };
  it("requires an Origin", () => expect(isAllowedOrigin(null, env)).toBe(false));
  it("accepts production", () => expect(isAllowedOrigin("https://synthecene.ai", {})).toBe(true));
  it("accepts a deploy preview of this site only", () => {
    expect(isAllowedOrigin("https://deploy-preview-12--my-site.netlify.app", env)).toBe(true);
    expect(isAllowedOrigin("https://deploy-preview-12--other.netlify.app", env)).toBe(false);
    expect(isAllowedOrigin("https://deploy-preview-12--myXsite.netlify.app", env)).toBe(false);
    expect(isAllowedOrigin("https://deploy-preview-12--my-site.netlify.app", {})).toBe(false);
  });
  it("escapes the site name", () => {
    expect(isAllowedOrigin("https://deploy-preview-1--aXb.netlify.app", { NETLIFY_SITE_NAME: "a.b" })).toBe(false);
  });
  it("allows localhost only in dev", () => {
    expect(isAllowedOrigin("http://localhost:8888", {})).toBe(false);
    expect(isAllowedOrigin("http://localhost:8888", { NETLIFY_DEV: "true" })).toBe(true);
  });
  it("rejects others", () => expect(isAllowedOrigin("https://evil.example", env)).toBe(false));
});
