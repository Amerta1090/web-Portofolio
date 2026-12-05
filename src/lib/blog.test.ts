import { describe, expect, it } from "vitest";
import { blogTagUrl, formatBlogDate, readingTime, slugifyTag } from "./blog";

describe("blog helpers", () => {
  it("formats dates in en-US long format", () => {
    expect(formatBlogDate(new Date("2026-03-15T00:00:00Z"))).toContain("2026");
  });

  it("computes reading time with a 1-minute floor", () => {
    expect(readingTime("")).toBe(1);
    expect(readingTime("word ".repeat(450))).toBe(3);
  });

  it("encodes slashes in tag slugs and URLs", () => {
    expect(slugifyTag("AI/ML")).toBe("AI~ML");
    expect(blogTagUrl("AI/ML")).toBe("/blog/tag/AI~ML");
  });
});
