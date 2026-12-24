import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { formatDecimal, formatDemand } from "../utils/format";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "peaks", label: "Top 10 peaks" },
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
  { id: "night", label: "Night" },
];

const INITIAL_VISIBLE = 16;

export default function IntervalTable({ rows, summary, onExport }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filteredRows = useMemo(() => {
    let list = rows;

    if (filter === "peaks") {
      list = [...rows]
        .sort((a, b) => b.demand - a.demand)
        .slice(0, 10)
        .sort((a, b) => a.index - b.index);
    } else if (filter !== "all") {
      list = rows.filter((row) => row.period === filter);
    }

    const trimmed = query.trim().toLowerCase();
    if (trimmed) {
      list = list.filter(
        (row) =>
          row.timeLabel.toLowerCase().includes(trimmed) ||
          row.fullLabel.toLowerCase().includes(trimmed) ||
          String(row.index) === trimmed
      );
    }

    return list;
  }, [rows, filter, query]);

  const minVal = summary.minRow?.demand ?? 0;
  const maxVal = summary.maxRow?.demand ?? 0;
  const span = Math.max(maxVal - minVal, 1);

  const isTrimmed =
    filter === "all" && !query.trim() && !showAll && filteredRows.length > INITIAL_VISIBLE;
  const visibleRows = isTrimmed
    ? filteredRows.slice(0, INITIAL_VISIBLE)
    : filteredRows;

  return (
    <section className="panel table-panel" aria-labelledby="table-heading">
      <div className="panel-head table-head">
        <div>
          <h2 id="table-heading">Interval schedule</h2>
          <p className="panel-sub">
            Showing {visibleRows.length} of {filteredRows.length} intervals
            {filter !== "all" || query.trim()
              ? ` (filtered from ${rows.length})`
              : ""}
          </p>
        </div>

        <div className="table-actions">
          <label className="search-box">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Jump to time (e.g. 19:30)"
              aria-label="Filter intervals by time"
            />
          </label>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onExport}
            disabled={!rows.length}
          >
            <Download size={14} aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="filter-row" role="tablist" aria-label="Filter schedule">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={filter === item.id ? "filter-chip active" : "filter-chip"}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="table-scroll">
        <table className="ledger-table">
          <thead>
            <tr>
              <th className="col-idx">#</th>
              <th>Timestamp</th>
              <th className="col-num">Predicted load</th>
              <th className="col-bar">Relative range</th>
              <th className="col-num">Temp</th>
              <th className="col-num">Humidity</th>
              <th>Note</th>
            </tr>
          </thead>

          <tbody>
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => {
                const isPeak = summary.maxRow?.timestamp === row.timestamp;
                const isLow = summary.minRow?.timestamp === row.timestamp;
                const pct = Math.max(
                  6,
                  Math.round(((row.demand - minVal) / span) * 100)
                );

                return (
                  <tr key={row.timestamp}>
                    <td className="col-idx mono">{row.index}</td>
                    <td className="mono ts-cell">{row.fullLabel}</td>
                    <td
                      className={
                        isPeak ? "col-num mono load-peak" : "col-num mono load-cell"
                      }
                    >
                      {formatDemand(row.demand)}
                    </td>
                    <td className="col-bar">
                      <div className="load-track" aria-hidden="true">
                        <div
                          className={isPeak ? "load-fill peak" : "load-fill"}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="col-num mono muted-cell">
                      {row.temperature !== null
                        ? `${formatDecimal(row.temperature)}°C`
                        : "—"}
                    </td>
                    <td className="col-num mono muted-cell">
                      {row.humidity !== null
                        ? `${formatDecimal(row.humidity)}%`
                        : "—"}
                    </td>
                    <td className="note-cell">
                      {isPeak && <span className="mini-tag peak">Peak</span>}
                      {!isPeak && isLow && (
                        <span className="mini-tag low">Low</span>
                      )}
                      {row.isHoliday && (
                        <span className="mini-tag holiday">Holiday</span>
                      )}
                      {!isPeak && !isLow && !row.isHoliday && (
                        <span className="dash">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="empty-row">
                  {rows.length === 0
                    ? "No forecast intervals available yet."
                    : query.trim()
                    ? `No intervals match “${query.trim()}”.`
                    : "No intervals in this period."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filter === "all" && !query.trim() && rows.length > INITIAL_VISIBLE && (
        <div className="table-more">
          <button
            type="button"
            className="text-link-btn"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? `Collapse to first ${INITIAL_VISIBLE} intervals`
              : `Show all ${rows.length} intervals`}
          </button>
        </div>
      )}
    </section>
  );
}
