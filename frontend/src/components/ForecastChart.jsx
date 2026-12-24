import { useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { formatDecimal, formatDemand } from "../utils/format";

const VIEW_MODES = [
  { id: "demand", label: "Demand" },
  { id: "compare", label: "With temp" },
  { id: "temperature", label: "Temp only" },
];

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-header">
        <span className="mono">{point.fullLabel}</span>
        {point.isHoliday && <span className="mini-tag holiday">Holiday</span>}
      </div>

      <div className="chart-tooltip-rows">
        <div className="chart-tooltip-row">
          <span className="tooltip-key">
            <span className="swatch pine" />
            Predicted load
          </span>
          <strong className="mono">{formatDemand(point.demand)}</strong>
        </div>

        {point.temperature !== null && (
          <div className="chart-tooltip-row">
            <span className="tooltip-key">
              <span className="swatch copper" />
              Temperature
            </span>
            <span className="mono">{formatDecimal(point.temperature)}°C</span>
          </div>
        )}

        {point.humidity !== null && (
          <div className="chart-tooltip-row">
            <span className="tooltip-key muted-key">Humidity</span>
            <span className="mono">{formatDecimal(point.humidity)}%</span>
          </div>
        )}

        {point.windSpeed !== null && (
          <div className="chart-tooltip-row">
            <span className="tooltip-key muted-key">Wind</span>
            <span className="mono">{formatDecimal(point.windSpeed)} km/h</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ForecastChart({ rows, summary }) {
  const [view, setView] = useState("demand");

  const hasWeather = rows.some((row) => row.temperature !== null);
  const effectiveView = hasWeather ? view : "demand";

  const showDemand = effectiveView === "demand" || effectiveView === "compare";
  const showTemp = effectiveView === "temperature" || effectiveView === "compare";

  const formatDemandTick = (val) => {
    if (Math.abs(val) >= 1000) {
      const k = val / 1000;
      return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
    }
    return String(Math.round(val));
  };

  return (
    <section className="panel chart-panel" aria-labelledby="chart-heading">
      <div className="panel-head">
        <div>
          <h2 id="chart-heading">Load curve</h2>
          <p className="panel-sub">
            {rows.length} intervals at 15-minute spacing
            {effectiveView === "compare"
              ? " · load overlaid with ambient temperature"
              : ""}
          </p>
        </div>

        {hasWeather && (
          <div
            className="segmented"
            role="tablist"
            aria-label="Chart series view"
          >
            {VIEW_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={effectiveView === mode.id}
                className={
                  effectiveView === mode.id
                    ? "segmented-btn active"
                    : "segmented-btn"
                }
                onClick={() => setView(mode.id)}
              >
                {mode.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="chart-area">
        {rows.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={rows}
              margin={{
                top: 14,
                right: effectiveView === "compare" ? 12 : 24,
                left: -4,
                bottom: 4,
              }}
            >
              <defs>
                <linearGradient id="loadFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1b4d3e" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#1b4d3e" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="#e8e3d9"
                strokeDasharray="3 4"
              />

              <XAxis
                dataKey="timeLabel"
                tick={{ fill: "#767a71", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                axisLine={{ stroke: "#ded8cc" }}
                tickLine={false}
                minTickGap={42}
                dy={6}
              />

              {showDemand && (
                <YAxis
                  yAxisId="demand"
                  domain={["auto", "auto"]}
                  tickFormatter={formatDemandTick}
                  tick={{ fill: "#767a71", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
              )}

              {showTemp && (
                <YAxis
                  yAxisId="temp"
                  orientation={effectiveView === "compare" ? "right" : "left"}
                  domain={["auto", "auto"]}
                  tickFormatter={(val) => `${Math.round(val)}°`}
                  tick={{ fill: "#b45309", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                  axisLine={false}
                  tickLine={false}
                  width={effectiveView === "compare" ? 38 : 44}
                />
              )}

              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: "#bfb8aa", strokeDasharray: "3 3" }}
              />

              {showDemand && summary.average > 0 && (
                <ReferenceLine
                  yAxisId="demand"
                  y={summary.average}
                  stroke="#92968b"
                  strokeDasharray="4 4"
                  strokeWidth={1}
                />
              )}

              {showDemand && (
                <Area
                  yAxisId="demand"
                  type="monotone"
                  dataKey="demand"
                  name="Predicted Demand"
                  stroke="#1b4d3e"
                  strokeWidth={2.2}
                  fill="url(#loadFill)"
                  dot={false}
                  activeDot={{
                    r: 4.5,
                    fill: "#1b4d3e",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
              )}

              {showTemp && (
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="temperature"
                  name="Temperature (°C)"
                  stroke="#b45309"
                  strokeWidth={effectiveView === "compare" ? 1.8 : 2.2}
                  strokeDasharray={effectiveView === "compare" ? "5 4" : undefined}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "#b45309",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
              )}

              {showDemand && summary.maxRow && (
                <ReferenceDot
                  yAxisId="demand"
                  x={summary.maxRow.timeLabel}
                  y={summary.maxRow.demand}
                  r={4.5}
                  fill="#b45309"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="empty-state">No forecast intervals available yet.</div>
        )}
      </div>

      {rows.length > 0 && (
        <div className="chart-footer">
          <div className="legend-row">
            {showDemand && (
              <span className="legend-item">
                <span className="legend-line pine" />
                Predicted load
              </span>
            )}
            {showDemand && (
              <span className="legend-item">
                <span className="legend-line dashed" />
                24h avg ({formatDemand(summary.average)})
              </span>
            )}
            {showDemand && summary.maxRow && (
              <span className="legend-item">
                <span className="legend-dot copper" />
                Peak at {summary.maxRow.timeLabel}
              </span>
            )}
            {showTemp && (
              <span className="legend-item">
                <span
                  className={
                    effectiveView === "compare"
                      ? "legend-line copper dashed-copper"
                      : "legend-line copper"
                  }
                />
                Temperature (°C)
              </span>
            )}
          </div>

          {summary.periodAverages.length > 0 && (
            <div className="period-strip">
              {summary.periodAverages.map((period) => (
                <div key={period.key} className="period-chip">
                  <span className="period-name">{period.label}</span>
                  <span className="mono period-val">
                    {formatDemand(period.average)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
