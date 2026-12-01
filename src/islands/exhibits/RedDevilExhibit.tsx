/**
 * MOTION-27 — Red Devil Dynamics, operable: the fitted Poisson GLM runs in the
 * page. The chart is the chance of a Manchester United goal in the next ten
 * minutes at every minute of the match, holding the rest of the match state.
 *
 * The instrument is the same rule as `app/services/prediction.py`; the numbers
 * come from `src/lib/exhibits/red-devil.ts` (which reads the exported model).
 * No transition, no loop: under reduced motion it is already a still.
 *
 * The outer box always renders, even before hydration, so the `client:visible`
 * observer has a box to measure (`astro-island` is `display: contents`). The
 * panel inside it appears only after mount, which keeps the server HTML free of
 * controls that cannot work.
 */
import { useState } from "react";
import {
  type MatchState,
  chanceCurve,
  goalChanceNextTen,
  groundNote,
  modelNote,
  redDevilDefaults,
  redDevilModel,
} from "../../lib/exhibits/red-devil";
import { useExhibitReady } from "./useExhibitReady";

const WIDTH = 600;
const HEIGHT = 226;
const LEFT = 44;
const TOP = 12;
const BOTTOM = 200;
const X = (minute: number) => LEFT + (minute / (redDevilModel.max_minute - 1)) * (WIDTH - LEFT);
const Y = (chance: number) => BOTTOM - chance * (BOTTOM - TOP);

function curvePath(curve: number[]): string {
  return curve
    .map(
      (chance, minute) =>
        `${minute === 0 ? "M" : "L"}${X(minute).toFixed(1)} ${Y(chance).toFixed(1)}`,
    )
    .join(" ");
}

export default function RedDevilExhibit() {
  const { ready, ref } = useExhibitReady<HTMLDivElement>();
  const [state, setState] = useState<MatchState>(redDevilDefaults);

  const chance = goalChanceNextTen(state);
  const curve = chanceCurve(state);
  const percent = (chance * 100).toFixed(1);

  const update = (key: keyof MatchState, value: number) =>
    setState((current) => ({ ...current, [key]: value }));

  return (
    <div
      ref={ref}
      data-exhibit-panel=""
      className={ready ? "absolute inset-0" : "pointer-events-none absolute inset-0"}
    >
      {ready && (
        <div className="flex h-full flex-col justify-center gap-5 overflow-y-auto bg-surface-secondary px-[4vw] pb-10 pt-20 text-text-primary">
          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-text-secondary">
              Chance of a goal in the next ten minutes
            </p>
            <p
              className="mt-1 text-5xl font-light leading-none tracking-tight tabular-nums"
              aria-live="polite"
            >
              {percent}%
            </p>
          </div>

          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`Chance of a Manchester United goal in the next ten minutes at every minute, from ${percent}% at minute ${state.minute}`}
          >
            {[0, 0.5, 1].map((value) => (
              <g key={value}>
                <line
                  x1={LEFT}
                  x2={WIDTH}
                  y1={Y(value)}
                  y2={Y(value)}
                  stroke="var(--color-border)"
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={value === 1 ? Y(value) - 8 : Y(value) + 5}
                  fill="var(--color-text-secondary)"
                  fontSize={13}
                  fontFamily="ui-monospace, monospace"
                >
                  {Math.round(value * 100)}%
                </text>
              </g>
            ))}
            <path
              d={curvePath(curve)}
              fill="none"
              stroke="var(--color-text-primary)"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <circle cx={X(state.minute)} cy={Y(chance)} r={6} fill="var(--color-brand-text)" />
            <text x={LEFT} y={HEIGHT - 2} fill="var(--color-text-secondary)" fontSize={13}>
              kick-off
            </text>
            <text
              x={WIDTH}
              y={HEIGHT - 2}
              textAnchor="end"
              fill="var(--color-text-secondary)"
              fontSize={13}
            >
              90&rsquo;
            </text>
          </svg>

          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm text-text-secondary">
              <span className="flex items-baseline justify-between gap-3">
                Minute{" "}
                <output className="font-mono text-text-primary tabular-nums">{state.minute}</output>
              </span>
              <input
                type="range"
                min={0}
                max={redDevilModel.max_minute - 1}
                value={state.minute}
                onChange={(event) => update("minute", Number(event.target.value))}
                className="h-7 w-full accent-brand"
              />
            </label>
            <label className="grid gap-1 text-sm text-text-secondary">
              <span className="flex items-baseline justify-between gap-3">
                Shots so far{" "}
                <output className="font-mono text-text-primary tabular-nums">{state.shots}</output>
              </span>
              <input
                type="range"
                min={0}
                max={30}
                value={state.shots}
                onChange={(event) => update("shots", Number(event.target.value))}
                className="h-7 w-full accent-brand"
              />
            </label>
            <label className="grid gap-1 text-sm text-text-secondary">
              <span className="flex items-baseline justify-between gap-3">
                Expected goals so far{" "}
                <output className="font-mono text-text-primary tabular-nums">
                  {state.xg.toFixed(2)}
                </output>
              </span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={state.xg}
                onChange={(event) => update("xg", Number(event.target.value))}
                className="h-7 w-full accent-brand"
              />
            </label>
            <fieldset className="grid content-end gap-1 text-sm text-text-secondary">
              <legend className="mb-1">Ground</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {[
                  { value: 1 as const, label: "Old Trafford" },
                  { value: 2 as const, label: "Away" },
                ].map((option) => (
                  <label
                    key={option.value}
                    className="inline-flex items-center gap-2 text-text-primary"
                  >
                    <input
                      type="radio"
                      name="rd-ground"
                      value={option.value}
                      checked={state.side === option.value}
                      onChange={() => update("side", option.value)}
                      className="accent-brand"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <p className="max-w-[62ch] text-sm leading-relaxed text-text-secondary">
            Runs in your browser: the Poisson model from the Red Devil repository ({modelNote()}).{" "}
            {groundNote()}
          </p>
        </div>
      )}
    </div>
  );
}
