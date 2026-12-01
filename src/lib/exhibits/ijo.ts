/**
 * MOTION-27 — the IJO PLIS exhibit: the two saved Prophet models, drawn by two
 * rules that this file owns and the caption reuses.
 *
 * 1. **Trading days only.** The saved models emit weekend dates, and their
 *    multiplicative seasonality returns negative prices there (the first IHSG
 *    forecast row is −14,935.93). The chart never draws a weekend row, and the
 *    caption states how many were dropped and how many of those were negative.
 *
 * 2. **Gaps by a series-relative rule.** A close is drawn as a gap when it sits
 *    more than `GAP_MULTIPLE` typical daily moves from the median of its
 *    neighbours. The threshold is derived from the series (median |Δ|/prev), so
 *    a calm series and a volatile one are judged by their own scale — the
 *    MOTION-20 defect was an absolute threshold that drew one spike and missed
 *    the rest.
 *
 * `buildIjoSeries` returns both the drawn arrays and the counts the caption
 * prints, so a test can recompute one from the other.
 */
import data from "../../../data/exhibits/ijo.json";
import { daysBetween, formatIsoDate, formatNumber, isTradingDay } from "./format";

export type IjoMarketId = "ihsg" | "usdidr";

export interface IjoPoint {
  date: string;
  value: number;
}

export interface IjoForecastRow {
  date: string;
  value: number;
  lower: number;
  upper: number;
}

export interface IjoMarket {
  trainedTo: string;
  historyFrom: string;
  historyPoints: number;
  history: [string, number][];
  forecast: [string, number, number, number][];
}

export interface IjoData {
  periods: number;
  markets: Record<IjoMarketId, IjoMarket>;
}

export interface IjoSeries {
  market: IjoMarketId;
  name: string;
  horizon: number;
  /** The last 260 closes, as stored. */
  history: IjoPoint[];
  /** Indices into `history` that are drawn as gaps. */
  gaps: number[];
  /** Contiguous runs of `history`, in order; the chart draws one path each. */
  segments: IjoPoint[][];
  /** Trading days only, within the horizon, in order. */
  forecast: IjoForecastRow[];
  last: IjoPoint;
  end: IjoForecastRow;
  band: { low: number; high: number };
  /** Weekend rows the raw forecast contains (dropped). */
  weekendDropped: number;
  /** Of those, how many are negative (the defect that forced the rule). */
  weekendNegative: number;
  /** Rows beyond the horizon that the model emitted (dropped). */
  beyondHorizon: number;
}

export const ijoData = data as unknown as IjoData;
export const IJO_HORIZONS = [7, 30, 90] as const;
export const GAP_MULTIPLE = 10;

const MARKET_NAMES: Record<IjoMarketId, string> = { ihsg: "IHSG", usdidr: "USD/IDR" };

export function marketName(market: IjoMarketId): string {
  return MARKET_NAMES[market];
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Indices whose close sits more than `multiple` typical daily moves from the
 * median of the six surrounding closes. Exported because the test recomputes
 * the caption from it, and because a second copy of the rule would drift.
 */
export function outlierGaps(values: number[], multiple = GAP_MULTIPLE): number[] {
  if (values.length < 3) return [];
  const typical = median(
    values.slice(1).map((value, i) => Math.abs(value - values[i]) / values[i]),
  );
  if (!Number.isFinite(typical) || typical === 0) return [];

  const gaps: number[] = [];
  values.forEach((value, i) => {
    const from = Math.max(0, i - 3);
    const neighbours = values.slice(from, i + 4).filter((_, k) => k !== Math.min(3, i));
    const middle = median(neighbours);
    if (Math.abs(value - middle) / middle > multiple * typical) gaps.push(i);
  });
  return gaps;
}

/** Contiguous runs of history with the gap rows removed. */
export function historySegments(history: IjoPoint[], gaps: number[]): IjoPoint[][] {
  const skip = new Set(gaps);
  const segments: IjoPoint[][] = [];
  let run: IjoPoint[] = [];
  history.forEach((point, i) => {
    if (skip.has(i)) {
      if (run.length > 0) segments.push(run);
      run = [];
      return;
    }
    run.push(point);
  });
  if (run.length > 0) segments.push(run);
  return segments;
}

/**
 * Build one market × horizon view. Throws rather than rendering a partial
 * series: a chart with no forecast row would print `undefined` as a number.
 */
export function buildIjoSeries(
  market: IjoMarketId,
  horizon: number,
  source: IjoData = ijoData,
): IjoSeries {
  const model = source.markets[market];
  if (!model) throw new Error(`unknown IJO market: ${market}`);

  const history: IjoPoint[] = model.history.map(([date, value]) => ({ date, value }));
  const last = history[history.length - 1];
  const raw = model.forecast.map(([date, value, lower, upper]) => ({
    date,
    value,
    lower,
    upper,
  }));

  const weekend = raw.filter((row) => !isTradingDay(row.date));
  const weekendNegative = weekend.filter((row) => row.value < 0).length;
  const withinHorizon = raw.filter((row) => daysBetween(model.trainedTo, row.date) <= horizon);
  const forecast = withinHorizon.filter((row) => isTradingDay(row.date));
  if (forecast.length === 0) {
    throw new Error(`no trading days inside a ${horizon}-day horizon for ${market}`);
  }

  const gaps = outlierGaps(history.map((point) => point.value));
  const end = forecast[forecast.length - 1];

  return {
    market,
    name: marketName(market),
    horizon,
    history,
    gaps,
    segments: historySegments(history, gaps),
    forecast,
    last,
    end,
    band: { low: end.lower, high: end.upper },
    weekendDropped: weekend.length,
    weekendNegative,
    beyondHorizon: raw.length - withinHorizon.length,
  };
}

/** The one-line readout under the chart, computed from the drawn rows. */
export function ijoReadout(series: IjoSeries): string {
  return `${series.name} forecast for ${formatIsoDate(series.end.date)} (${series.horizon} days after the last close, ${formatNumber(series.last.value)}), band ${formatNumber(series.band.low)} – ${formatNumber(series.band.high)}`;
}

/**
 * The caveat, computed from the same arrays the chart draws. Two rules are
 * stated (trading days, series-relative gaps); the numbers come from the series.
 */
export function ijoCaption(series: IjoSeries): string {
  const negative =
    series.weekendNegative > 0
      ? `, ${series.weekendNegative} of them with negative prices (multiplicative seasonality)`
      : "";
  const weekend =
    series.weekendDropped === 0
      ? "The saved models emit no weekend dates for this market"
      : `The saved models emit ${series.weekendDropped} weekend dates for ${series.name}${negative}, so the chart skips them`;
  const gap =
    series.gaps.length === 0
      ? `No ${series.name} close sits more than ${GAP_MULTIPLE} typical daily moves from its neighbours.`
      : `${series.gaps.length === 1 ? "One close" : `${series.gaps.length} closes`} in the ${series.name} source data sit more than ${GAP_MULTIPLE} typical daily moves from their neighbours and are drawn as gaps (${series.gaps
          .map((i) => formatIsoDate(series.history[i].date))
          .join(", ")}).`;
  return `Trading days only: ${weekend}. ${gap} Model output, not advice.`;
}
