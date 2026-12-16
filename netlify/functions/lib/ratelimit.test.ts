import { expect, it } from "vitest";
import { createRateLimiter } from "./ratelimit.ts";

it("allows 5 per window per key, then again after the window", () => {
  let t = 0;
  const l = createRateLimiter(5, 600_000, () => t);
  for (let i = 0; i < 5; i++) expect(l.allow("a")).toBe(true);
  expect(l.allow("a")).toBe(false);
  expect(l.allow("b")).toBe(true);
  t = 600_001;
  expect(l.allow("a")).toBe(true);
});

it("forgets addresses that have been quiet for a whole window", () => {
  let t = 0;
  const l = createRateLimiter(5, 600_000, () => t);
  for (let i = 0; i < 1500; i++) l.allow("ip-" + i);
  expect(l.size()).toBe(1500);
  t = 600_001;
  l.allow("fresh");
  expect(l.size()).toBe(1);
});
