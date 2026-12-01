import { describe, expect, it } from "vitest";
import { daysBetween, formatIsoDate, formatNumber, groupThousands, isTradingDay } from "./format";

describe("exhibit formatting", () => {
  it("groups thousands without depending on Intl", () => {
    expect(groupThousands(1896)).toBe("1,896");
    expect(groupThousands(2268)).toBe("2,268");
    expect(groupThousands(999)).toBe("999");
    expect(groupThousands(1234567)).toBe("1,234,567");
    expect(groupThousands(-1896)).toBe("-1,896");
  });

  it("keeps the requested decimals and groups the whole part", () => {
    expect(formatNumber(6127.38)).toBe("6,127");
    expect(formatNumber(17878, 2)).toBe("17,878.00");
    expect(formatNumber(1.45, 2)).toBe("1.45");
    expect(formatNumber(-14935.93, 2)).toBe("-14,935.93");
  });

  it("formats ISO dates in UTC, with no timezone shift", () => {
    expect(formatIsoDate("2026-05-29")).toBe("29 May 2026");
    expect(formatIsoDate("2026-01-01")).toBe("1 Jan 2026");
    // A late-evening UTC instant must not roll to the previous day anywhere.
    expect(formatIsoDate("2025-12-31")).toBe("31 Dec 2025");
    expect(formatIsoDate("not-a-date")).toBe("not-a-date");
  });

  it("counts whole days between ISO dates", () => {
    expect(daysBetween("2026-05-29", "2026-06-01")).toBe(3);
    expect(daysBetween("2026-05-29", "2026-05-29")).toBe(0);
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
  });

  it("treats Monday–Friday as trading days", () => {
    // 2026-06-01 is a Monday; 2026-05-30 a Saturday.
    expect(isTradingDay("2026-06-01")).toBe(true);
    expect(isTradingDay("2026-05-30")).toBe(false);
    expect(isTradingDay("2026-05-31")).toBe(false);
  });
});
