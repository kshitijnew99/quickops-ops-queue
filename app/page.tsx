"use client";

import { Feedback, LoadingTeam, LoadingRows, ActionLabel, type Action } from "./feedback";
import Image from "next/image";
import { QueueSummary } from "./queue-summary";
import logo from "./quickops-logo.png";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { skills, type QueueState } from "@/lib/types";

const priorityNames: Record<number, string> = { 1: "High", 2: "Medium", 3: "Low" };
const reasonNames: Record<string, string> = { no_matching_skill: "No matching skill", no_capacity: "No capacity" };

async function api(path: string, options?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", ...options });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error || "Something went wrong."), { fields: body.fields });
  return body;
}

export default function Home() {
  const [data, setData] = useState<QueueState>({ agents: [], requests: [] });
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Action | null>(null);
  const [completed, setCompleted] = useState<Action | null>(null);
  const busy = pending !== null;
  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const titleInput = useRef<HTMLInputElement>(null);
  const reload = useCallback(async () => setData(await api("/api/queue")), []);

  const refresh = useCallback(async (saved = "") => {
    setLoading(true);
    setError("");
    try {
      await reload();
      setRefreshNeeded(false);
    } catch {
      setRefreshNeeded(true);
      setError(saved + "Could not load the queue. Refresh to try again.");
    } finally {
      setLoading(false);
    }
  }, [reload]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!completed) return;
    const timer = window.setTimeout(() => setCompleted(null), 1600);
    return () => window.clearTimeout(timer);
  }, [completed]);

  async function mutate(action: Action, form?: HTMLFormElement) {
    const values = form && new FormData(form);
    setPending(action);
    setCompleted(null);
    setError("");
    setMessage("");
    let summary: string;
    try {
      if (form && values) {
        await api("/api/requests", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: values.get("title"), priority: Number(values.get("priority")), skill: values.get("skill"), effortPoints: Number(values.get("effortPoints")) }),
        });
        form.reset();
        setFields({});
        summary = "Request created. Run assignment when ready.";
      } else {
        const result = await api("/api/assign", { method: "POST" });
        summary = `${result.assignedCount} request${result.assignedCount === 1 ? "" : "s"} assigned. ${result.unassignedIds.length} unassigned.`;
      }
    } catch (error) {
      if (form && error && typeof error === "object" && "fields" in error) {
        setFields(error.fields as Record<string, string> || {});
      }
      setError(error instanceof Error ? error.message : "Could not save changes.");
      setPending(null);
      return;
    }

    try {
      await reload();
      setMessage(summary);
      setCompleted(action);
    } catch {
      setRefreshNeeded(true);
      setError(summary + " Refresh to see the latest queue.");
    } finally {
      setPending(null);
    }
  }

  function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate("create", event.currentTarget);
  }

  const assigned = data.requests.filter(r => r.assignedAgentId).length;
  const totalCapacity = data.agents.reduce((sum, a) => sum + a.capacityPoints, 0);
  const usedCapacity = data.requests.reduce((sum, r) => sum + (r.assignedAgentId ? r.effortPoints : 0), 0);
  const visible = data.requests.filter(r =>
    (priority === "all" || r.priority === Number(priority)) &&
    (status === "all" || (status === "assigned" ? !!r.assignedAgentId : !r.assignedAgentId)) &&
    `${r.title} ${r.id} ${r.skill}`.toLowerCase().includes(search.toLowerCase()));

  return <>
    <a className="skip-link" href="#main-content">Skip to queue workspace</a>
    <header className="topbar">
      <div className="brand">
        <Image src={logo} alt="QuickOps" width={132} height={44} unoptimized loading="eager" />
        <span className="workspace">Operations workspace</span>
      </div>
      <span className="local-label"><i /> Local workspace</span>
    </header>
    <main id="main-content" tabIndex={-1}>
      <div className="breadcrumb">Workspace <span>/</span> Operations queue</div>
      <section className="page-heading"><div><div className="eyebrow">TEAM OPERATIONS</div><h1>A clear queue. A focused team.</h1><p>Triage incoming work and put the right request in the right hands.</p></div><button className="primary" onClick={() => { titleInput.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" }); titleInput.current?.focus({ preventScroll: true }); }}><span aria-hidden="true">＋</span> New request</button></section>

      <QueueSummary total={data.requests.length} assigned={assigned}
        free={totalCapacity - usedCapacity} capacity={totalCapacity} loading={loading} />

      <section className="team-section" aria-labelledby="team-heading"><div className="section-title"><h2 id="team-heading">Team capacity</h2><span>Skills and available bandwidth</span></div><div className="team-grid">
        {loading ? <LoadingTeam /> : data.agents.map((agent, index) => {
          const used = data.requests.filter(r => r.assignedAgentId === agent.id).reduce((sum, r) => sum + r.effortPoints, 0);
          return <article className="agent" key={agent.id}><div className="agent-top"><div className={`avatar avatar-${index}`}>{agent.name.slice(0, 1)}</div><div><h3>{agent.name}</h3><span className="agent-skills">{agent.skills.map(skill => <span key={skill}>{skill.toUpperCase()}</span>)}</span></div><span className={`availability ${used === agent.capacityPoints ? "full" : ""}`}>{used === agent.capacityPoints ? "At capacity" : `${agent.capacityPoints - used} pts free`}</span></div><div className="capacity-label"><span>Allocated workload</span><strong>{used} / {agent.capacityPoints} pts</strong></div><div className="capacity-track" role="progressbar" aria-label={`${agent.name} allocated workload`} aria-valuenow={used} aria-valuemax={agent.capacityPoints}>
            <div style={{ transform: `scaleX(${used / agent.capacityPoints})` }} />
          </div></article>;
        })}
      </div></section>

      {(message || error) && <Feedback key={error || message} error={!!error} text={error || message}
        retry={refreshNeeded ? () => void refresh() : undefined}
        dismiss={() => { setMessage(""); setError(""); }} />}

      <div className="content-grid"><section className="panel queue-panel" aria-labelledby="queue-heading">
        <div className="panel-heading"><div><h2 id="queue-heading">Request queue <span className="count">{data.requests.length}</span></h2><p>Prioritized and ready for your next move.</p></div><button className="primary assign-button" onClick={() => mutate("assign")} disabled={busy || loading || refreshNeeded}><ActionLabel action="assign" pending={pending} completed={completed} /></button></div>
        <div className="filters"><label className="search"><span className="sr-only">Search requests</span><span aria-hidden="true">⌕</span><input placeholder="Search requests…" value={search} onChange={e => setSearch(e.target.value)} /></label><label><span className="sr-only">Filter priority</span><select aria-label="Filter priority" value={priority} onChange={e => setPriority(e.target.value)}><option value="all">All priorities</option><option value="1">High priority</option><option value="2">Medium priority</option><option value="3">Low priority</option></select></label><label><span className="sr-only">Filter assignment</span><select aria-label="Filter assignment" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All assignments</option><option value="assigned">Assigned</option><option value="unassigned">Unassigned</option></select></label></div>
        <div className="table-wrap" role="region" aria-label="Request queue, scroll horizontally for more columns" tabIndex={0} aria-busy={loading}><table><thead><tr><th>Request</th><th>Priority</th><th>Skill</th><th>Effort</th><th>Assignment</th></tr></thead><tbody key={loading ? "loading" : "ready"}>
          {loading ? <LoadingRows /> : visible.map(request => {
            const agent = data.agents.find(a => a.id === request.assignedAgentId);
            return <tr key={request.id}><td><span className="request-id" title={request.id}>{request.id.startsWith("R-") ? request.id.slice(0, 10).toUpperCase() : request.id}</span><strong className="request-title">{request.title}</strong></td><td><span className={`priority priority-${request.priority}`}><i />{priorityNames[request.priority]}</span></td><td><span className="skill">{request.skill.toUpperCase()}</span></td><td className="effort">{request.effortPoints}<span> pts</span></td><td>{agent ? <span className="assigned-person"><span className="tiny-avatar">{agent.name[0]}</span>{agent.name}</span> : <span className={`unassigned ${request.unassignedReason ? "blocked" : ""}`}><span>{request.unassignedReason ? reasonNames[request.unassignedReason] : "Pending assignment"}</span><small>Unassigned</small></span>}</td></tr>;
          })}
        </tbody></table>{loading && <div className="sr-only" role="status">Loading your queue…</div>}{!loading && !refreshNeeded && visible.length === 0 && <div className="empty">No requests match these filters.<button className="text-button" onClick={() => { setSearch(""); setPriority("all"); setStatus("all"); }}>Clear filters</button></div>}</div>
        <div className="table-footer"><span>Showing {visible.length} of {data.requests.length} requests</span><span>Sorted by priority, then oldest first</span></div>
      </section>

      <aside><section className="panel create-panel" aria-labelledby="create-heading"><div className="panel-heading"><div><h2 id="create-heading">Create a request</h2><p>Capture the work. We’ll find the fit.</p></div></div><form onSubmit={createRequest} aria-busy={pending === "create"} onChange={() => { if (completed === "create") setCompleted(null); }}>
        <fieldset disabled={pending === "create"}>
        <label htmlFor="title">Request title</label><input ref={titleInput} id="title" name="title" placeholder="What needs to get done?" minLength={3} maxLength={120} required aria-invalid={!!fields.title} aria-describedby={fields.title ? "title-error" : undefined} />{fields.title && <small className="field-error" id="title-error">{fields.title}</small>}
        <label htmlFor="priority">Priority</label><select id="priority" name="priority" defaultValue="2" aria-invalid={!!fields.priority} aria-describedby={fields.priority ? "priority-error" : undefined}><option value="1">1 · High priority</option><option value="2">2 · Medium priority</option><option value="3">3 · Low priority</option></select>{fields.priority && <small className="field-error" id="priority-error">{fields.priority}</small>}
        <div className="form-row"><div><label htmlFor="skill">Required skill</label><select id="skill" name="skill" aria-invalid={!!fields.skill} aria-describedby={fields.skill ? "skill-error" : undefined}>{skills.map(skill => <option key={skill} value={skill}>{skill.toUpperCase()}</option>)}</select>{fields.skill && <small className="field-error" id="skill-error">{fields.skill}</small>}</div><div><label htmlFor="effort">Effort points</label><input id="effort" name="effortPoints" type="number" min="1" max="5" step="1" defaultValue="1" required aria-invalid={!!fields.effortPoints} aria-describedby={fields.effortPoints ? "effort-error" : undefined} />{fields.effortPoints && <small className="field-error" id="effort-error">{fields.effortPoints}</small>}</div></div>
        <p className="form-hint">1–5 points, based on the size of the task.</p><button type="submit" className="primary" disabled={busy || loading || refreshNeeded}><ActionLabel action="create" pending={pending} completed={completed} /></button><p className="form-footnote">New requests start unassigned.</p>
      </fieldset></form></section><section className="how-it-works"><span className="info-icon" aria-hidden="true">i</span><div><h3>Fair by design. Predictable by default.</h3><p>Urgent work goes first. Requests go to a skilled teammate with the most capacity left after assignment.</p><p>Existing assignments always stay in place.</p></div></section></aside></div>
      <footer><span><span className="footer-dot" /> Your workspace, saved locally</span><span>QuickOps / Operations made clear</span></footer>
    </main>
  </>;
}
