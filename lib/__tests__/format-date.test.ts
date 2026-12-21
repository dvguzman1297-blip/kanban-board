import { describe, expect, it } from "vitest";
import { daysUntil, dueClass, formatDate } from "../format-date";

const today = "2026-12-21";

describe("formatDate", () => {
  it("names the days either side of today", () => {
    expect(formatDate("2026-12-20", today)).toBe("Yesterday");
    expect(formatDate("2026-12-21", today)).toBe("Today");
    expect(formatDate("2026-12-22", today)).toBe("Tomorrow");
  });
  it("adds the year only when it differs", () => {
    expect(formatDate("2026-12-25", today)).toBe("Dec 25");
    expect(formatDate("2027-01-03", today)).toBe("Jan 3, 2027");
  });
  it("counts whole days across a year boundary", () => {
    expect(daysUntil("2027-01-01", "2026-12-31")).toBe(1);
  });
});

describe("dueClass", () => {
  it("flags overdue and imminent work, but never finished work", () => {
    expect(dueClass("2026-12-19", today)).toContain("rose");
    expect(dueClass("2026-12-22", today)).toContain("amber");
    expect(dueClass("2026-12-19", today, true)).toBe("text-zinc-500");
  });
});
