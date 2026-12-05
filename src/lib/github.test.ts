import { describe, expect, it } from "vitest";
import { deriveMetrics, deriveWeeklyPattern } from "./github";

describe("github pure derivations", () => {
  it("maps GitHub commit_activity days[0] to Sunday (not Monday)", () => {
    const pattern = deriveWeeklyPattern([
      { week: 1700000000, total: 10, days: [10, 1, 2, 3, 4, 5, 6] },
    ]);
    expect(pattern).toEqual({ sun: 10, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 });
  });

  it("derives UTC weekday and month consistently without local timezone shift", () => {
    // 2026-03-01 is a Sunday in UTC
    const metrics = deriveMetrics({
      totalContributions: 5,
      weeks: [
        {
          days: [
            { date: "2026-03-01", count: 5, level: 3 },
            { date: "2026-03-02", count: 0, level: 0 },
          ],
        },
      ],
    });
    expect(metrics.most_active_day).toBe("sun");
    expect(metrics.busiest_month).toBe("March");
    expect(metrics.longest_streak).toBe(1);
  });
});
