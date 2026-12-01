import { describe, expect, it } from "vitest";
import {
  type MatchState,
  chanceCurve,
  goalChanceNextTen,
  goalIntensity,
  groundNote,
  modelNote,
  predictedIntervals,
  redDevilDefaults,
  redDevilModel,
} from "./red-devil";

const state: MatchState = { minute: 75, shots: 12, xg: 1.45, side: 1 };

describe("Red Devil exhibit — the fitted Poisson GLM", () => {
  it("reads the six coefficients, the interval step and the fit size from the data file", () => {
    expect(Object.keys(redDevilModel.coefficients)).toEqual([
      "const",
      "minute",
      "side",
      "shots",
      "xg",
      "fastBreak",
    ]);
    expect(redDevilModel.interval_minutes).toBe(5);
    expect(redDevilModel.max_minute).toBe(90);
    expect(redDevilModel.observations).toBeGreaterThan(0);
  });

  it("predicts the intervals app/services/prediction.py predicts", () => {
    // first = ceil((minute + 1) / 5) * 5, then +5, and both ends must be ≤ 90.
    expect(predictedIntervals(0)).toEqual([5, 10]);
    expect(predictedIntervals(75)).toEqual([80, 85]);
    expect(predictedIntervals(80)).toEqual([85, 90]);
    expect(predictedIntervals(85)).toEqual([90]);
    expect(predictedIntervals(89)).toEqual([90]);
    expect(predictedIntervals(90)).toEqual([]);
  });

  it("keeps the survival transform: p = 1 − exp(−Σλ), always inside (0, 1)", () => {
    for (let minute = 0; minute < 90; minute += 1) {
      const p = goalChanceNextTen({ ...state, minute });
      expect(p).toBeGreaterThan(0);
      expect(p).toBeLessThan(1);
    }
  });

  it("pins the default match state to the number the instrument prints", () => {
    // 13.77…% — the same state the mock's three jurors read as 13.7–13.8%.
    expect((goalChanceNextTen(state) * 100).toFixed(1)).toBe("13.8");
    expect(redDevilDefaults).toEqual(state);
  });

  it("moves the chance the way the fitted coefficients say it should", () => {
    const base = goalChanceNextTen(state);
    expect(goalChanceNextTen({ ...state, xg: state.xg + 0.5 })).toBeGreaterThan(base);
    expect(goalChanceNextTen({ ...state, shots: state.shots + 5 })).toBeLessThan(base);
    // Later in the match there is less time left, so the next-ten-minutes chance falls.
    expect(goalChanceNextTen({ ...state, minute: 85 })).toBeLessThan(base);
  });

  it("draws a curve whose value at each minute equals the readout at that minute", () => {
    const curve = chanceCurve(state);
    expect(curve).toHaveLength(redDevilModel.max_minute);
    expect(curve[75]).toBe(goalChanceNextTen({ ...state, minute: 75 }));
    // The fitted minute coefficient is negative, so a later interval has a lower
    // intensity — the curve falls because the window moves, not because of time left.
    expect(goalIntensity(90, state)).toBeLessThan(goalIntensity(85, state));
  });

  it("computes the ground caveat from the stored p-value, not from a typed sentence", () => {
    expect(redDevilModel.pValues.side).toBeCloseTo(0.3176, 4);
    expect(groundNote()).toBe("Ground is not significant in the fit (p = 0.32).");
    expect(
      groundNote({ ...redDevilModel, pValues: { ...redDevilModel.pValues, side: 0.01 } }),
    ).toBe("Ground is significant in the fit (p = 0.01).");
  });

  it("computes the fit note from the coefficient count and observation count", () => {
    expect(modelNote()).toBe("six coefficients, fitted on 2,268 five-minute intervals");
    const small = { ...redDevilModel, observations: 12 };
    expect(modelNote(small)).toContain("12 five-minute intervals");
  });

  it("is deterministic: the same state always gives the same chance", () => {
    expect(goalChanceNextTen(state)).toBe(goalChanceNextTen({ ...state }));
  });
});
