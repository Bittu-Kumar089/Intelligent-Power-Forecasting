
import { useEffect, useState } from "react";

import {
  Activity,
  Zap,
  CloudSun,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Download,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { getForecast, getHealth } from "./services/api";
import "./App.css";

function App() {
  const [forecast, setForecast] = useState([]);
  const [weather, setWeather] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      await getHealth();
      setApiOnline(true);

      const data = await getForecast();

      setForecast(data.forecast || []);
      setWeather(data.weather || []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setApiOnline(false);
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to connect to forecasting API."
      );
    } finally {
      setLoading(false);
    }
  };

  // Download forecast records as CSV
  const downloadCSV = () => {
    if (!forecast.length) return;

    const headers = ["Timestamp", "Predicted Demand"];

    const rows = forecast.map((item) => [
      item.timestamp,
      item.predicted_demand,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Intelligent_Power_Demand_Forecasting_System.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const values = forecast.map((item) =>
    Number(item.predicted_demand)
  );

  const average = values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;

  const minimum = values.length ? Math.min(...values) : 0;
  const maximum = values.length ? Math.max(...values) : 0;

  const formatNumber = (value) =>
    Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    });

  // Format weather values to avoid long decimal numbers
  const formatWeather = (value) => {
    if (value === undefined || value === null || value === "") {
      return "—";
    }

    const number = Number(value);

    return Number.isFinite(number) ? number.toFixed(1) : "—";
  };

  const chartData = forecast.map((item) => ({
    time: new Date(item.timestamp).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    demand: Number(item.predicted_demand),
  }));

  const latestWeather = weather[0];

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Zap size={23} />
          </div>

          <div>
            <h2>Intelligent Power Demand</h2>
            <p>FORECASTING SYSTEM</p>
          </div>
        </div>

        <div className="topbar-right">
          <span className={apiOnline ? "status online" : "status offline"}>
            {apiOnline ? (
              <CheckCircle2 size={15} />
            ) : (
              <AlertCircle size={15} />
            )}

            {apiOnline ? "API Connected" : "API Offline"}
          </span>

          <button
            className="refresh-btn"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">POWER ANALYTICS / OVERVIEW</p>

            <h1>Power Demand Forecast</h1>

            <p className="subtitle">
              Intelligent electricity demand prediction for Dhanbad,
              Jharkhand.
            </p>
          </div>

          <div className="location-tag">📍 Dhanbad, India</div>
        </section>

        {error && (
          <div className="error-message">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading">Loading forecast data...</div>
        ) : (
          <>
            {/* Dashboard Metrics */}
            <section className="metrics-grid">
              <MetricCard
                title="Average Predicted Demand"
                value={formatNumber(average)}
                icon={<Activity />}
                description="Across 96 forecast intervals"
              />

              <MetricCard
                title="Peak Predicted Demand"
                value={formatNumber(maximum)}
                icon={<TrendingUp />}
                description="Maximum forecast value"
              />

              <MetricCard
                title="Minimum Predicted Demand"
                value={formatNumber(minimum)}
                icon={<Zap />}
                description="Minimum forecast value"
              />

              <MetricCard
                title="Weather Temperature"
                value={
                  latestWeather
                    ? `${formatWeather(latestWeather.Temperature)}°C`
                    : "—"
                }
                icon={<CloudSun />}
                description={
                  latestWeather
                    ? `Humidity ${formatWeather(latestWeather.Humidity)}%`
                    : "Weather unavailable"
                }
              />
            </section>

            {/* Forecast Chart */}
            <section className="chart-card">
              <div className="section-heading">
                <div>
                  <h2>24-Hour Demand Forecast</h2>
                  <p>
                    Predicted electricity demand at 15-minute intervals
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <span className="interval-badge">
                    96 intervals · 15 min
                  </span>

                  <button
                    className="download-btn"
                    onClick={downloadCSV}
                    disabled={!forecast.length}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "11px 16px",
                      border: "1px solid #38bdf8",
                      borderRadius: "8px",
                      background: forecast.length ? "#164e63" : "#263246",
                      color: "#ffffff",
                      cursor: forecast.length ? "pointer" : "not-allowed",
                      fontSize: "14px",
                      fontWeight: 600,
                    }}
                  >
                    <Download size={16} />
                    Download CSV
                  </button>
                </div>
              </div>

              <div className="chart-container">
                {forecast.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#263246"
                      />

                      <XAxis
                        dataKey="time"
                        stroke="#8793a8"
                        minTickGap={45}
                      />

                      <YAxis
                        stroke="#8793a8"
                        tickFormatter={(value) =>
                          `${Math.round(value / 1000)}k`
                        }
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#172235",
                          border: "1px solid #34435b",
                          borderRadius: "10px",
                          color: "#fff",
                        }}
                      />

                      <Line
                        type="monotone"
                        dataKey="demand"
                        name="Predicted Demand"
                        stroke="#38bdf8"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p>No forecast data available.</p>
                )}
              </div>
            </section>

            {/* Forecast Records Table */}
            <section className="table-card">
              <div className="section-heading">
                <div>
                  <h2>Forecast Data Records</h2>
                  <p>
                    Detailed 15-minute electricity demand predictions
                  </p>
                </div>
              </div>

              <div className="table-wrapper">
                <table className="forecast-table">
                  <thead>
                    <tr>
                      <th>Sr. No.</th>
                      <th>Timestamp</th>
                      <th>Predicted Demand</th>
                    </tr>
                  </thead>

                  <tbody>
                    {forecast.map((item, index) => (
                      <tr key={item.timestamp}>
                        <td>{index + 1}</td>

                        <td>
                          {new Date(item.timestamp).toLocaleString("en-IN")}
                        </td>

                        <td className="demand-value">
                          {formatNumber(item.predicted_demand)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="table-footer">
                Total records: {forecast.length} · 15-minute intervals
              </p>
            </section>

            {/* Weather and Forecast Information */}
            <section className="info-grid">
              <div className="info-card">
                <h3>
                  <CloudSun size={19} />
                  Weather Information
                </h3>

                <p>Provider: Open-Meteo</p>

                <p>
                  Temperature: {formatWeather(latestWeather?.Temperature)} °C
                </p>

                <p>
                  Humidity: {formatWeather(latestWeather?.Humidity)} %
                </p>

                <p>
                  Wind Speed: {formatWeather(latestWeather?.WindSpeed)}
                </p>
              </div>

              <div className="info-card">
                <h3>
                  <Activity size={19} />
                  Forecast Information
                </h3>

                <p>Location: Dhanbad, Jharkhand</p>
                <p>Forecast intervals: {forecast.length}</p>
                <p>Interval: 15 minutes</p>
                <p>Last updated: {lastUpdated || "—"}</p>
              </div>
            </section>

            <p className="disclaimer">
              Experimental forecast: historical demand data is from 2017.
              Predictions are not validated as current Dhanbad electricity
              demand. Demand units are unspecified in the source dataset.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

function MetricCard({ title, value, icon, description }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{title}</span>
        <div className="metric-icon">{icon}</div>
      </div>

      <h2>{value}</h2>
      <p>{description}</p>
    </div>
  );
}

export default App;
