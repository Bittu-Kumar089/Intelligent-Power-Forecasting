export const formatDemand = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return num.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });
};

export const formatDecimal = (value, digits = 1) => {
  if (value === undefined || value === null || value === "") return "—";
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(digits) : "—";
};

export const formatTime24 = (timestamp) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

export const formatDateShort = (timestamp) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

export const formatDateTimeShort = (timestamp) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

export const formatUpdatedTime = (date) => {
  if (!date) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export const getDayPeriod = (timestamp) => {
  const hour = new Date(timestamp).getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
};

export const PERIOD_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

export const buildForecastRows = (forecast = [], weather = []) => {
  // Match weather records by timestamp first, falling back to index
  const weatherByTime = new Map();
  weather.forEach((entry) => {
    if (entry?.timestamp) {
      weatherByTime.set(entry.timestamp, entry);
    }
  });

  return forecast.map((item, index) => {
    const matched = weatherByTime.get(item.timestamp) || weather[index] || null;
    const demand = Number(item.predicted_demand);
    const temp =
      matched?.Temperature !== undefined ? Number(matched.Temperature) : null;
    const humidity =
      matched?.Humidity !== undefined ? Number(matched.Humidity) : null;
    const wind =
      matched?.WindSpeed !== undefined ? Number(matched.WindSpeed) : null;

    return {
      index: index + 1,
      timestamp: item.timestamp,
      timeLabel: formatTime24(item.timestamp),
      dateLabel: formatDateShort(item.timestamp),
      fullLabel: formatDateTimeShort(item.timestamp),
      period: getDayPeriod(item.timestamp),
      demand: Number.isFinite(demand) ? demand : 0,
      isHoliday: Boolean(item.is_holiday),
      temperature: Number.isFinite(temp) ? temp : null,
      humidity: Number.isFinite(humidity) ? humidity : null,
      windSpeed: Number.isFinite(wind) ? wind : null,
    };
  });
};

export const computeSummary = (rows = []) => {
  if (!rows.length) {
    return {
      count: 0,
      average: 0,
      minRow: null,
      maxRow: null,
      avgTemp: null,
      avgHumidity: null,
      hasHoliday: false,
      periodAverages: [],
    };
  }

  let total = 0;
  let minRow = rows[0];
  let maxRow = rows[0];
  let tempSum = 0;
  let tempCount = 0;
  let humSum = 0;
  let humCount = 0;
  let hasHoliday = false;

  const periodBuckets = {
    morning: [],
    afternoon: [],
    evening: [],
    night: [],
  };

  for (const row of rows) {
    total += row.demand;
    if (row.demand < minRow.demand) minRow = row;
    if (row.demand > maxRow.demand) maxRow = row;
    if (row.isHoliday) hasHoliday = true;
    if (row.temperature !== null) {
      tempSum += row.temperature;
      tempCount += 1;
    }
    if (row.humidity !== null) {
      humSum += row.humidity;
      humCount += 1;
    }
    periodBuckets[row.period].push(row.demand);
  }

  const periodAverages = ["morning", "afternoon", "evening", "night"]
    .filter((key) => periodBuckets[key].length > 0)
    .map((key) => {
      const items = periodBuckets[key];
      const avg = items.reduce((sum, v) => sum + v, 0) / items.length;
      return {
        key,
        label: PERIOD_LABELS[key],
        average: avg,
        intervals: items.length,
      };
    });

  return {
    count: rows.length,
    average: total / rows.length,
    minRow,
    maxRow,
    avgTemp: tempCount ? tempSum / tempCount : null,
    avgHumidity: humCount ? humSum / humCount : null,
    hasHoliday,
    periodAverages,
  };
};

export const exportRowsToCSV = (rows = []) => {
  if (!rows.length) return;

  const headers = [
    "Interval",
    "Timestamp",
    "Predicted Demand",
    "Temperature (C)",
    "Humidity (%)",
    "Wind Speed (km/h)",
    "Holiday",
  ];

  const csvRows = rows.map((row) => [
    row.index,
    row.timestamp,
    row.demand,
    row.temperature !== null ? row.temperature.toFixed(1) : "",
    row.humidity !== null ? row.humidity.toFixed(1) : "",
    row.windSpeed !== null ? row.windSpeed.toFixed(1) : "",
    row.isHoliday ? "Yes" : "No",
  ]);

  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const content = [
    headers.map(escape).join(","),
    ...csvRows.map((r) => r.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `dhanbad-power-forecast-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
