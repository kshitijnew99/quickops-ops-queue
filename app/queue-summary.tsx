import { Counter } from "./feedback";
import "./queue-summary.css";

type SummaryProps = {
  total: number;
  assigned: number;
  free: number;
  capacity: number;
  loading: boolean;
};

export function QueueSummary({ total, assigned, free, capacity, loading }: SummaryProps) {
  const available = capacity ? free / capacity : 0;
  const counts = [
    { label: "Total requests", value: total, color: "info" },
    { label: "Assigned", value: assigned, color: "success" },
    { label: "Unassigned", value: total - assigned, color: "warning" },
  ];

  return (
    <section className="metrics" aria-label="Queue overview" aria-busy={loading}>
      {counts.map(({ label, value, color }, index) => {
        const percent = total ? (value / total) * 100 : 0;
        return (
          <div className="metric" key={label}>
            <span>{label}</span>
            <strong><Counter value={value} loading={loading} /></strong>
            <small>{loading ? "…" : index === 0 ? "All priorities" :
              total ? `${Math.round(percent)}% of requests` : "No requests"}</small>
            <svg className="summary-ring" viewBox="0 0 48 48" aria-hidden="true" fill="none" strokeWidth="4">
              <circle cx="24" cy="24" r="20" stroke="var(--border-subtle)" />
              <circle cx="24" cy="24" r="20" pathLength="100" stroke={`var(--${color}-text)`}
                strokeDasharray="100 100" strokeDashoffset={loading ? 100 : 100 - percent}
                transform="rotate(-90 24 24)" />
            </svg>
          </div>
        );
      })}
      <div className="metric capacity-spotlight">
        <span>Available capacity</span>
        <strong>
          <Counter value={free} loading={loading} />
          {!loading && <small>/ {capacity} pts</small>}
        </strong>
        <small>{loading ? "…" : capacity ? `${Math.round(available * 100)}% of capacity free` : "No capacity"}</small>
        <div className="capacity-track" aria-hidden="true">
          <div style={{ transform: `scaleX(${loading ? 0 : available})` }} />
        </div>
      </div>
    </section>
  );
}
