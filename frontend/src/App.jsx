import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Download, RefreshCw, Info } from "lucide-react";
import { getForecast, getHealth } from "./services/api";
import ForecastChart from "./components/ForecastChart";
import IntervalTable from "./components/IntervalTable";
import {
  buildForecastRows,
  computeSummary,
  exportRowsToCSV,
  formatDecimal,
  formatDemand,
  formatUpdatedTime,
} from "./utils/format";
import "./App.css";

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="brand-mark"
    >
      <rect width="32" height="32" rx="7" fill="#1b4d3e" />
      <path
        d="M6.5 19.5h4.2l2.3-7.5 3.6 10.5 2.6-6.2 1.8 3.2h4.5"
        stroke="#f6f4ef"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16.6" cy="22.5" r="1.4" fill="#e6a868" />
    </svg>
  );
}

function DashboardSkeleton() {
  return (
    <div className="skeleton-wrap" aria-live="polite" aria-busy="true">
      <div className="loading-note">
        <RefreshCw size={15} className="spin" aria-hidden="true" />
        Fetching Dhanbad weather and running the 24-hour forecast…
      </div>

      <div className="summary-strip skeleton-strip">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="summary-cell">
            <div className="skel skel-sm" />
            <div className="skel skel-lg" />
            <div className="skel skel-md" />
          </div>
        ))}
      </div>

      <div className="content-grid">
        <div className="panel skel-panel-chart">
          <div className="skel skel-md" />
          <div className="skel skel-chart" />
        </div>
        <div className="panel skel-panel-side">
          <div className="skel skel-md" />
          <div className="skel skel-block" />
          <div className="skel skel-block" />
        </div>
      </div>
    </div>
  );
}

function App() {
  const [forecast, setForecast] = useState([]);
  const [weather, setWeather] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboard = useCallback(async () => {
    await getHealth();
    const data = await getForecast();
    return {
      forecast: data.forecast || [],
      weather: data.weather || [],
      updatedAt: new Date(),
    };
  }, []);

  useEffect(() => {
    let active = true;

    fetchDashboard()
      .then((result) => {
        if (!active) return;
        setApiOnline(true);
        setForecast(result.forecast);
        setWeather(result.weather);
        setLastUpdated(result.updatedAt);
      })
      .catch((err) => {
        if (!active) return;
        setApiOnline(false);
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Could not reach the forecasting service."
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchDashboard]);

  const handleRefresh = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await fetchDashboard();
      setApiOnline(true);
      setForecast(result.forecast);
      setWeather(result.weather);
      setLastUpdated(result.updatedAt);
    } catch (err) {
      setApiOnline(false);
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Could not reach the forecasting service."
      );
    } finally {
      setLoading(false);
    }
  };

  const rows = useMemo(
    () => buildForecastRows(forecast, weather),
    [forecast, weather]
  );

  const summary = useMemo(() => computeSummary(rows), [rows]);

  const firstRow = rows[0];
  const lastRow = rows[rows.length - 1];
  const currentWeather = weather[0] || null;

  const windowLabel =
    firstRow && lastRow
      ? `${firstRow.dateLabel}, ${firstRow.timeLabel} – ${lastRow.dateLabel}, ${lastRow.timeLabel}`
      : "Dhanbad, Jharkhand";

  const handleExport = () => exportRowsToCSV(rows);

  const swingRatio =
    summary.minRow && summary.maxRow && summary.minRow.demand > 0
      ? (summary.maxRow.demand / summary.minRow.demand).toFixed(1)
      : null;

  const digestSentence =
    summary.count > 0 && summary.maxRow && summary.minRow
      ? `Demand is expected to range from ${formatDemand(
          summary.minRow.demand
        )} around ${summary.minRow.timeLabel} up to ${formatDemand(
          summary.maxRow.demand
        )} near ${summary.maxRow.timeLabel}${
          swingRatio ? ` (about ${swingRatio}× the low)` : ""
        }.${
          summary.avgTemp !== null
            ? ` Temperatures average ${formatDecimal(
                summary.avgTemp
              )}°C across the window`
            : ""
        }${
          summary.avgHumidity !== null
            ? ` with roughly ${formatDecimal(
                summary.avgHumidity,
                0
              )}% humidity.`
            : summary.avgTemp !== null
            ? "."
            : ""
        }${
          summary.hasHoliday
            ? " This window includes a Jharkhand holiday date, which the model factors in."
            : ""
        }`
      : "Waiting for forecast data to summarize the next 24 hours.";

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <BrandMark />
            <div className="brand-copy">
              <span className="brand-title">
                Intelligent Power Demand Forecasting Platform
              </span>
              <span className="brand-sub">
                Dhanbad, Jharkhand · 24-hour load outlook
              </span>
            </div>
          </div>

          <div className="topbar-controls">
            <span
              className={apiOnline ? "conn-pill online" : "conn-pill offline"}
            >
              <span className="conn-dot" aria-hidden="true" />
              {loading && !lastUpdated
                ? "Checking API"
                : apiOnline
                ? "Live API"
                : "Offline"}
            </span>

            {lastUpdated && (
              <span className="updated-label mono">
                {formatUpdatedTime(lastUpdated)}
              </span>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                className={loading ? "spin" : ""}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="page">
        <section className="masthead">
          <div className="masthead-copy">
            <h1>Next 24 hours in Dhanbad</h1>
            <p className="masthead-sub">
              A 15-minute electricity demand outlook built with historical load
              patterns, Jharkhand holiday dates, and live Open-Meteo weather.
            </p>
          </div>

          <div className="masthead-actions">
            <div className="window-pill mono">{windowLabel}</div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExport}
              disabled={!rows.length}
            >
              <Download size={14} aria-hidden="true" />
              Download CSV
            </button>
          </div>
        </section>

        {error && (
          <div className="notice-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <div className="notice-error-text">
              <strong>Unable to load forecast.</strong> {error}
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRefresh}
            >
              Try again
            </button>
          </div>
        )}

        {loading && !rows.length ? (
          <DashboardSkeleton />
        ) : rows.length > 0 ? (
          <>
            <section
              className="summary-strip"
              aria-label="Forecast summary metrics"
            >
              <div className="summary-cell">
                <span className="summary-label">Average load</span>
                <span className="summary-value mono">
                  {formatDemand(summary.average)}
                </span>
                <span className="summary-note">
                  Across {summary.count} readings
                </span>
              </div>

              <div className="summary-cell">
                <span className="summary-label">Expected peak</span>
                <span className="summary-value mono accent-copper">
                  {formatDemand(summary.maxRow?.demand ?? 0)}
                </span>
                <span className="summary-note">
                  {summary.maxRow
                    ? `Around ${summary.maxRow.timeLabel} · ${summary.maxRow.dateLabel}`
                    : "No peak yet"}
                </span>
              </div>

              <div className="summary-cell">
                <span className="summary-label">Lowest point</span>
                <span className="summary-value mono">
                  {formatDemand(summary.minRow?.demand ?? 0)}
                </span>
                <span className="summary-note">
                  {summary.minRow
                    ? `Around ${summary.minRow.timeLabel} · ${summary.minRow.dateLabel}`
                    : "No low yet"}
                </span>
              </div>

              <div className="summary-cell">
                <span className="summary-label">Outside right now</span>
                <span className="summary-value mono">
                  {currentWeather
                    ? `${formatDecimal(currentWeather.Temperature)}°C`
                    : "—"}
                </span>
                <span className="summary-note">
                  {currentWeather
                    ? `${formatDecimal(
                        currentWeather.Humidity,
                        0
                      )}% humidity · ${formatDecimal(
                        currentWeather.WindSpeed
                      )} km/h wind`
                    : "Weather unavailable"}
                </span>
              </div>
            </section>

            <div className="content-grid">
              <ForecastChart rows={rows} summary={summary} />

              <aside className="side-stack">
                <section className="panel side-panel">
                  <h2>At a glance</h2>
                  <p className="digest-copy">{digestSentence}</p>
                </section>

                <section className="panel side-panel">
                  <h2>Conditions &amp; model</h2>
                  <dl className="meta-list">
                    <div>
                      <dt>Location</dt>
                      <dd>Dhanbad, Jharkhand</dd>
                    </div>
                    <div>
                      <dt>Model</dt>
                      <dd>Random Forest (recursive)</dd>
                    </div>
                    <div>
                      <dt>Resolution</dt>
                      <dd className="mono">96 × 15 min</dd>
                    </div>
                    <div>
                      <dt>Weather source</dt>
                      <dd>Open-Meteo</dd>
                    </div>
                    <div>
                      <dt>Temperature</dt>
                      <dd className="mono">
                        {currentWeather
                          ? `${formatDecimal(currentWeather.Temperature)}°C`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Humidity</dt>
                      <dd className="mono">
                        {currentWeather
                          ? `${formatDecimal(currentWeather.Humidity)}%`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Wind speed</dt>
                      <dd className="mono">
                        {currentWeather
                          ? `${formatDecimal(currentWeather.WindSpeed)} km/h`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Holiday flag</dt>
                      <dd>
                        {summary.hasHoliday
                          ? "Includes holiday"
                          : "Standard day"}
                      </dd>
                    </div>
                  </dl>
                </section>

                <div className="disclaimer-note">
                  <Info size={15} aria-hidden="true" />
                  <p>
                    <strong>Experimental output.</strong> Historical demand data
                    in this project is from 2017 and demand units aren’t
                    specified in the source file, so treat these numbers as a
                    prototype rather than live utility dispatch figures.
                  </p>
                </div>
              </aside>
            </div>

            <IntervalTable
              rows={rows}
              summary={summary}
              onExport={handleExport}
            />
          </>
        ) : (
          !error && (
            <section className="panel empty-panel">
              <p>No forecast intervals were returned by the API.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleRefresh}
              >
                Reload forecast
              </button>
            </section>
          )
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>
            Built by Bittu Kumar in Dhanbad, Jharkhand — an experimental ML
            forecasting project.
          </span>
          <div className="footer-links">
            <a
              href="https://github.com/Bittu-Kumar089/Intelligent-Power-Forecasting"
              target="_blank"
              rel="noreferrer"
            >
              Source on GitHub
            </a>
            <span className="dot-sep" aria-hidden="true">
              ·
            </span>
            <span>FastAPI &amp; Open-Meteo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
