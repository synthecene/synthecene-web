import { describe, expect, it } from "vitest";
import { normaliseSource, validateEmail } from "./validate.ts";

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
    expect(normaliseSource("/products/synthdeck")).toBe("/products/synthdeck");
    expect(normaliseSource("=1+1")).toBe("unknown");
  });
});
