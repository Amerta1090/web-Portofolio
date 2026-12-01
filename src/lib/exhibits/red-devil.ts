/**
 * MOTION-27 — the Red Devil Dynamics exhibit: the fitted Poisson GLM, re-run in
 * the browser exactly as `app/services/prediction.py` runs it.
 *
 * The coefficients, p-values, interval step and observation count are read from
 * `data/exhibits/red-devil.json`, which `scripts/build-exhibits.py` produced from
 * `app/models/poisson_model.pkl` (a statsmodels Poisson GLM). Nothing here types
 * a coefficient, an interval or a p-value.
 *
 * The rule, copied from the service and not "improved":
 *
 *   first  = ceil((minute + 1) / step) * step
 *   second = first + step
 *   λ      = Σ exp(β · [1, end, side, shots, xG, 0])   over ends ≤ 90
 *   p      = 1 − exp(−λ)
 *
 * `cumulative_fast_break` is held at 0, as the service does: the page has no
 * input for it, so it must not pretend to.
 */
import data from "../../../data/exhibits/red-devil.json";
import { groupThousands } from "./format";

export interface RedDevilCoefficients {
  const: number;
  minute: number;
  side: number;
  shots: number;
  xg: number;
  fastBreak: number;
}

export interface RedDevilModel {
  family: string;
  response: string;
  observations: number;
  interval_minutes: number;
  max_minute: number;
  terms: string[];
  coefficients: RedDevilCoefficients;
  pValues: RedDevilCoefficients;
}

export interface MatchState {
  /** Current match minute, 0–89. */
  minute: number;
  /** Cumulative shots so far. */
  shots: number;
  /** Cumulative expected goals so far. */
  xg: number;
  /** 1 = Old Trafford, 2 = away. */
  side: 1 | 2;
}

export const redDevilModel = data.model as RedDevilModel;
export const redDevilDefaults = data.defaults as MatchState;

/** Predicted goals in the five-minute interval that ends at `intervalEnd`. */
export function goalIntensity(
  intervalEnd: number,
  state: MatchState,
  model: RedDevilModel = redDevilModel,
): number {
  const c = model.coefficients;
  return Math.exp(
    c.const +
      c.minute * intervalEnd +
      c.side * state.side +
      c.shots * state.shots +
      c.xg * state.xg +
      c.fastBreak * 0,
  );
}

/** The interval ends the service would predict, in order. */
export function predictedIntervals(minute: number, model: RedDevilModel = redDevilModel): number[] {
  const step = model.interval_minutes;
  const first = Math.ceil((minute + 1) / step) * step;
  return [first, first + step].filter((end) => end <= model.max_minute);
}

/** Chance of at least one goal in the next ten minutes, from this match state. */
export function goalChanceNextTen(state: MatchState, model: RedDevilModel = redDevilModel): number {
  const ends = predictedIntervals(state.minute, model);
  if (ends.length === 0) return 0;
  const lambda = ends.reduce((sum, end) => sum + goalIntensity(end, state, model), 0);
  return 1 - Math.exp(-lambda);
}

/** The chance at every minute of the match, holding the other inputs fixed. */
export function chanceCurve(state: MatchState, model: RedDevilModel = redDevilModel): number[] {
  const curve: number[] = [];
  for (let minute = 0; minute < model.max_minute; minute += 1) {
    curve.push(goalChanceNextTen({ ...state, minute }, model));
  }
  return curve;
}

/**
 * The caveat printed under the chart, computed from the fitted model.
 * The plan quotes "p = 0.32"; this rounds the stored p-value so the sentence
 * cannot drift from the fit.
 */
export function groundNote(model: RedDevilModel = redDevilModel): string {
  const p = model.pValues.side.toFixed(2);
  return model.pValues.side < 0.05
    ? `Ground is significant in the fit (p = ${p}).`
    : `Ground is not significant in the fit (p = ${p}).`;
}

/** "six coefficients, fitted on 2,268 five-minute intervals" — from the file. */
export function modelNote(model: RedDevilModel = redDevilModel): string {
  const count = Object.keys(model.coefficients).length;
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight"];
  const label = words[count] ?? String(count);
  return `${label} coefficients, fitted on ${groupThousands(model.observations)} five-minute intervals`;
}
