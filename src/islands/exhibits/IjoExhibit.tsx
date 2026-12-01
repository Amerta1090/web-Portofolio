/**
 * MOTION-27 — IJO PLIS, operable: the two saved Prophet models, drawn from the
 * rows `scripts/build-exhibits.py` exported with `make_future_dataframe(90)`.
 *
 * Two rules, both owned by `src/lib/exhibits/ijo.ts`:
 *   - trading days only (the saved models emit negative weekend prices);
 *   - gaps by a series-relative rule, not by a typed date.
 * The caption under the chart is `ijoCaption(series)` — the same arrays, so the
 * sentence cannot claim something the chart does not draw.
 *
 * The outer box always renders (see `useExhibitReady`): `client:visible` needs a
 * box, and the panel appears only after mount so no control exists pre-JS.
 */
import { type ReactNode, useState } from "react";
import { formatIsoDate, formatNumber } from "../../lib/exhibits/format";
import {
  IJO_HORIZONS,
  type IjoMarketId,
  buildIjoSeries,
  ijoCaption,
  ijoReadout,
  marketName,
} from "../../lib/exhibits/ijo";
import { useExhibitReady } from "./useExhibitReady";

const WIDTH = 600;
const HEIGHT = 240;
const LEFT = 52;
const TOP = 12;
const BOTTOM = 212;

function ticksFor(low: number, high: number): { min: number; max: number; step: number } {
  const step = [50, 100, 250, 500, 1000, 2500].find((s) => (high - low) / s <= 4) ?? 5000;
  return {
    min: Math.floor(low / step) * step,
    max: Math.ceil(high / step) * step,
    step,
  };
}

export default function IjoExhibit() {
  const { ready, ref } = useExhibitReady<HTMLDivElement>();
  const [market, setMarket] = useState<IjoMarketId>("ihsg");
  const [horizon, setHorizon] = useState<number>(30);

  let panel: ReactNode = null;
  if (ready) {
    const series = buildIjoSeries(market, horizon);
    const total = series.history.length + series.forecast.length;
    const X = (index: number) => LEFT + (index / Math.max(total - 1, 1)) * (WIDTH - LEFT);
    const splitIndex = series.history.length - 1;

    const values = [
      ...series.history.map((point) => point.value),
      ...series.forecast.flatMap((row) => [row.lower, row.upper]),
    ];
    const { min, max, step } = ticksFor(Math.min(...values), Math.max(...values));
    const Y = (value: number) => BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP);

    const ticks: number[] = [];
    for (let value = min; value <= max + 1e-6; value += step) ticks.push(value);

    const historyIndex = new Map(series.history.map((point, i) => [point, i]));
    const historyPath = series.segments
      .map((segment) =>
        segment
          .map((point, k) => {
            const index = historyIndex.get(point) ?? 0;
            return `${k === 0 ? "M" : "L"}${X(index).toFixed(1)} ${Y(point.value).toFixed(1)}`;
          })
          .join(" "),
      )
      .join(" ");

    const forecastIndex = (i: number) => splitIndex + 1 + i;
    const forecastPath = `M${series.forecast
      .map((row, i) => `${X(forecastIndex(i)).toFixed(1)} ${Y(row.value).toFixed(1)}`)
      .join("L")}`;
    const bandPath =
      `M${series.forecast
        .map((row, i) => `${X(forecastIndex(i)).toFixed(1)} ${Y(row.upper).toFixed(1)}`)
        .join("L")}` +
      `L${[...series.forecast]
        .reverse()
        .map(
          (row, i) =>
            `${X(forecastIndex(series.forecast.length - 1 - i)).toFixed(1)} ${Y(row.lower).toFixed(1)}`,
        )
        .join("L")}Z`;

    panel = (
      <div className="flex h-full flex-col justify-center gap-4 overflow-y-auto bg-surface-secondary px-[4vw] pb-10 pt-20 text-text-primary">
        <div>
          <p className="font-mono text-xs uppercase tracking-wide text-text-secondary">
            {series.name} forecast &middot; {formatIsoDate(series.end.date)}
          </p>
          <p
            className="mt-1 text-5xl font-light leading-none tracking-tight tabular-nums"
            aria-live="polite"
          >
            {formatNumber(series.end.value)}
          </p>
          <p className="mt-2 text-sm text-text-secondary">{ijoReadout(series)}</p>
        </div>

        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`${series.name}: the last ${series.history.length} closes, then the ${horizon}-day forecast with its 80% band, drawn on trading days only`}
        >
          {ticks.map((value, k) => (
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
                y={k === ticks.length - 1 ? Y(value) - 8 : Y(value) + 5}
                fill="var(--color-text-secondary)"
                fontSize={12}
                fontFamily="ui-monospace, monospace"
              >
                {formatNumber(value)}
              </text>
            </g>
          ))}

          <path d={bandPath} fill="var(--color-text-primary)" fillOpacity={0.14} stroke="none" />
          <path d={historyPath} fill="none" stroke="var(--color-border-strong)" strokeWidth={1.6} />
          <path d={forecastPath} fill="none" stroke="var(--color-text-primary)" strokeWidth={2.4} />
          <line
            x1={X(splitIndex)}
            x2={X(splitIndex)}
            y1={TOP - 4}
            y2={BOTTOM}
            stroke="var(--color-border)"
            strokeWidth={1}
            strokeDasharray="3 4"
          />
          <circle cx={X(total - 1)} cy={Y(series.end.value)} r={5} fill="var(--color-brand-text)" />
          <text
            x={X(splitIndex) - 8}
            y={TOP + 8}
            textAnchor="end"
            fill="var(--color-text-secondary)"
            fontSize={12}
          >
            last close &middot; forecast &rarr;
          </text>
          <text x={LEFT} y={HEIGHT - 2} fill="var(--color-text-secondary)" fontSize={12}>
            {formatIsoDate(series.history[0].date)}
          </text>
          <text
            x={WIDTH}
            y={HEIGHT - 2}
            textAnchor="end"
            fill="var(--color-text-secondary)"
            fontSize={12}
          >
            {formatIsoDate(series.end.date)}
          </text>
        </svg>

        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
            <legend className="sr-only">Market</legend>
            {(["ihsg", "usdidr"] as const).map((option) => (
              <label key={option} className="inline-flex items-center gap-2 text-text-primary">
                <input
                  type="radio"
                  name="ijo-market"
                  value={option}
                  checked={market === option}
                  onChange={() => setMarket(option)}
                  className="accent-brand"
                />
                {marketName(option)}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
            <legend className="sr-only">Horizon</legend>
            {IJO_HORIZONS.map((option) => (
              <label key={option} className="inline-flex items-center gap-2 text-text-primary">
                <input
                  type="radio"
                  name="ijo-horizon"
                  value={option}
                  checked={horizon === option}
                  onChange={() => setHorizon(option)}
                  className="accent-brand"
                />
                {option} days
              </label>
            ))}
          </fieldset>
        </div>

        <p className="max-w-[64ch] text-sm leading-relaxed text-text-secondary">
          {ijoCaption(series)}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-exhibit-panel=""
      className={ready ? "absolute inset-0" : "pointer-events-none absolute inset-0"}
    >
      {panel}
    </div>
  );
}
