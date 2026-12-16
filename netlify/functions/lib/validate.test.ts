import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMAIL_RE, normaliseSource, validateEmail } from "./validate.ts";

describe("validateEmail", () => {
  it("accepts a@b.co and normalises", () => {
    expect(validateEmail("a@b.co")).toBe("a@b.co");
    expect(validateEmail("  A.B+x@Example.COM ")).toBe("a.b+x@example.com");
  });
  it.each(["a@b", "a@@b.co", "", "   ", `${"a".repeat(250)}@b.co`, "a@b.co\nx", "a b@c.co"])(
    "rejects %j",
    (v) => expect(validateEmail(v)).toBeNull(),
  );
  it("rejects the formula injection value", () => {
    expect(validateEmail('=HYPERLINK("http://x")@evil.example')).toBeNull();
    expect(validateEmail("+a@b.co")).toBeNull();
  });
  it("accepts 254 characters and rejects 255", () => {
    const tail = "@b.co";
    expect(validateEmail("a".repeat(254 - tail.length) + tail)).not.toBeNull();
    expect(validateEmail("a".repeat(255 - tail.length) + tail)).toBeNull();
  });
});

describe("normaliseSource", () => {
  it("keeps allowed sources and falls back to unknown", () => {
    expect(normaliseSource("/products")).toBe("/products");
    expect(normaliseSource("/products/synthdeck")).toBe("unknown");
    expect(normaliseSource("=1+1")).toBe("unknown");
  });
});

describe("the web form's email pattern", () => {
  it("is the same pattern as the server's", () => {
    const web = readFileSync(new URL("../../../web/src/app/waitlist/email.ts", import.meta.url), "utf8");
    const m = web.match(/EMAIL_PATTERN =\s*\/(.+)\/([a-z]*);/);
    expect(m, "EMAIL_PATTERN not found in web/src/app/waitlist/email.ts").not.toBeNull();
    expect(m![1]).toBe(EMAIL_RE.source);
    expect(m![2]).toBe(EMAIL_RE.flags);
  });
});
