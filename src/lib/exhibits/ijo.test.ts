import { describe, expect, it } from "vitest";
import { daysBetween, formatIsoDate, isTradingDay } from "./format";
import {
  GAP_MULTIPLE,
  buildIjoSeries,
  historySegments,
  ijoCaption,
  ijoData,
  ijoReadout,
  outlierGaps,
} from "./ijo";

describe("IJO exhibit — the saved Prophet models, trading days only", () => {
  it("ships both markets with a 90-row forecast each", () => {
    expect(Object.keys(ijoData.markets)).toEqual(["ihsg", "usdidr"]);
    for (const market of ["ihsg", "usdidr"] as const) {
      expect(ijoData.markets[market].forecast).toHaveLength(90);
      expect(ijoData.markets[market].history.length).toBeGreaterThan(30);
    }
  });

  it("draws only trading days, inside the horizon, after the last close", () => {
    for (const horizon of [7, 30, 90]) {
      for (const market of ["ihsg", "usdidr"] as const) {
        const series = buildIjoSeries(market, horizon);
        expect(series.forecast.length).toBeGreaterThan(0);
        for (const row of series.forecast) {
          expect(isTradingDay(row.date), `${market} ${row.date} is a weekend`).toBe(true);
          const age = daysBetween(series.last.date, row.date);
          expect(age).toBeGreaterThan(0);
          expect(age).toBeLessThanOrEqual(horizon);
        }
        // The last drawn row is the horizon's last trading day, and the band is its band.
        expect(series.end).toEqual(series.forecast[series.forecast.length - 1]);
        expect(series.band).toEqual({ low: series.end.lower, high: series.end.upper });
      }
    }
  });

  it("closes the MOTION-20 defect: the raw forecast does emit negative weekend prices", () => {
    // The rule only earns its place if the artefact still shows the defect.
    const raw = ijoData.markets.ihsg.forecast;
    const weekend = raw.filter(([date]) => !isTradingDay(date));
    expect(weekend.length).toBeGreaterThan(0);
    expect(weekend.some(([, value]) => value < 0)).toBe(true);

    const series = buildIjoSeries("ihsg", 90);
    expect(series.weekendDropped).toBe(weekend.length);
    expect(series.weekendNegative).toBeGreaterThan(0);
    expect(series.forecast.every((row) => row.value > 0)).toBe(true);
  });

  it("breaks the history at a series-relative gap, not at a typed date", () => {
    // USD/IDR is the market the MOTION-20 finding was about: the old caption
    // named one bad close while the chart drew several spikes.
    const series = buildIjoSeries("usdidr", 30);
    const values = series.history.map((point) => point.value);
    expect(series.gaps).toEqual(outlierGaps(values));
    expect(series.segments).toEqual(historySegments(series.history, series.gaps));

    // A gap is a break, not a deleted point: every non-gap close is still drawn.
    const drawn = series.segments.flat().length;
    expect(drawn).toBe(series.history.length - series.gaps.length);
    expect(series.gaps.length).toBeGreaterThan(1);

    // The rule is relative: doubling the scale of the series changes nothing.
    const doubled = values.map((value) => value * 2);
    expect(outlierGaps(doubled)).toEqual(series.gaps);
  });

  it("computes the caption and the readout from the drawn arrays", () => {
    const series = buildIjoSeries("usdidr", 30);
    const caption = ijoCaption(series);

    expect(caption).toContain(`${series.weekendDropped} weekend dates`);
    expect(caption).toContain(`${series.weekendNegative} of them with negative prices`);
    expect(caption).toContain(`more than ${GAP_MULTIPLE} typical daily moves`);
    expect(caption).toContain(`${series.gaps.length} closes`);
    for (const index of series.gaps) {
      expect(caption).toContain(formatIsoDate(series.history[index].date));
    }
    expect(caption.endsWith("Model output, not advice.")).toBe(true);

    const readout = ijoReadout(series);
    expect(readout).toContain(series.name);
    expect(readout).toContain(`${series.horizon} days after the last close`);
    expect(readout).toContain(formatIsoDate(series.end.date));

    // A different market and horizon must move the caption: it is computed, not typed.
    const other = buildIjoSeries("ihsg", 7);
    expect(ijoReadout(other)).not.toBe(readout);
    expect(ijoCaption(other)).not.toBe(caption);
    // IHSG's last year has no gap under the same rule, so its caption says so.
    expect(ijoCaption(other)).toContain("No IHSG close sits more than");
  });

  it("recomputes the caption when the data changes (proof it is not hand-written)", () => {
    const series = buildIjoSeries("ihsg", 30);
    const edited = { ...series, weekendDropped: 99, weekendNegative: 0, gaps: [] };
    const caption = ijoCaption(edited);
    expect(caption).toContain("99 weekend dates");
    expect(caption).not.toContain("negative prices");
    expect(caption).toContain(`No IHSG close sits more than ${GAP_MULTIPLE} typical daily moves`);
  });

  it("is deterministic", () => {
    expect(buildIjoSeries("usdidr", 90)).toEqual(buildIjoSeries("usdidr", 90));
  });
});
