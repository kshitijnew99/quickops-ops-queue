import { useEffect, useState } from "react";

export type Action = "assign" | "create";

export function Counter({ value, loading }: { value: number; loading: boolean }) {
  if (loading) return <span className="placeholder metric-placeholder" aria-hidden="true" />;
  return <span key={value} className="digits">
    <span className="sr-only">{value}</span>
    {String(value).split("").map((digit, i) =>
      <span key={i} className="digit" aria-hidden="true">{digit}</span>
    )}
  </span>;
}

function Check() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
    <path d="M3 10l5 5 9-10" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="check-stroke" />
  </svg>;
}

const labels = {
  assign: ["Run assignment", "Assigning…", "Run complete"],
  create: ["Add to queue", "Adding…", "Added"],
};

export function ActionLabel({ action, pending, completed }: {
  action: Action; pending: Action | null; completed: Action | null;
}) {
  const state = pending === action ? 1 : completed === action ? 2 : 0;
  return <span className="action-slot">
    <span aria-hidden="true" className="action-size">＋ {labels[action][0]}</span>
    <span key={state} className="action-label">
      {state === 2 ? <Check /> : state === 0 && <span aria-hidden="true">{action === "assign" ? "↗" : "＋"}</span>}
      {labels[action][state]}
    </span>
  </span>;
}

export function Feedback({ text, error, retry, dismiss }: {
  text: string; error: boolean; retry?: () => void; dismiss: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (error || paused || closing) return;
    const id = window.setTimeout(() => setClosing(true), 5500);
    return () => window.clearTimeout(id);
  }, [error, paused, closing]);

  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(dismiss, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160);
    return () => window.clearTimeout(id);
  }, [closing, dismiss]);

  return <div className={`notice toast ${error ? "error" : "success"}`} data-closing={closing}
    onMouseEnter={() => setPaused(true)} onMouseLeave={e => setPaused(e.currentTarget.matches(":focus-within"))}
    onFocus={() => setPaused(true)} onBlur={e => setPaused(e.currentTarget.matches(":hover"))}>
    {!error && <Check />}
    <span role={error ? "alert" : "status"}>{text}</span>
    {retry ? <button type="button" onClick={retry}>Refresh queue</button> :
      <button type="button" aria-label="Dismiss notification" onClick={() => setClosing(true)}>×</button>}
  </div>;
}

export function LoadingTeam() {
  return [0, 1, 2].map(i =>
    <div key={i} className="agent loading-agent" aria-hidden="true">
      <div className="agent-top"><div className="avatar placeholder" /><div className="placeholder" /></div>
      <div className="capacity-label"><div className="placeholder" /></div>
      <div className="capacity-track placeholder" />
    </div>
  );
}

export function LoadingRows() {
  return [0, 1, 2, 3, 4].map(i =>
    <tr key={i} aria-hidden="true">
      {[0, 1, 2, 3, 4].map(j => <td key={j}><div className="placeholder" /></td>)}
    </tr>
  );
}
