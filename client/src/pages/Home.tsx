import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Cloud,
  FileText,
  Fingerprint,
  Laptop,
  LayoutDashboard,
  Network,
  Search,
  Shield,
  ShieldAlert,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  MAX_IMPORT_BYTES,
  correlateEvents,
  parseLogContent,
  type FindingSeverity,
  type LogEvent,
  type LogFinding,
  type LogSource,
} from "@/lib/log-analysis";
import { SAMPLE_EVENTS } from "@/lib/sample-data";

type View = "overview" | "findings" | "events";
type SourceFilter = "all" | LogSource;
type Notice = { tone: "info" | "success" | "error"; text: string };

const SOURCE_META: Record<LogSource, { label: string; Icon: LucideIcon }> = {
  identity: { label: "Identity", Icon: Fingerprint },
  endpoint: { label: "Endpoint", Icon: Laptop },
  network: { label: "Network", Icon: Network },
  cloud: { label: "Cloud", Icon: Cloud },
};

const NAV_ITEMS: { id: View; label: string; Icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "findings", label: "Detections", Icon: ShieldAlert },
  { id: "events", label: "Event stream", Icon: Activity },
];

function formatUtc(value: string) {
  return `${new Intl.DateTimeFormat("en", {
    timeZone: "UTC",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value))} UTC`;
}

function eventLabel(eventType: string) {
  return eventType
    .replaceAll(".", " · ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function SourcePill({ source }: { source: LogSource }) {
  const { label, Icon } = SOURCE_META[source];
  return (
    <span className={`source-pill source-${source}`}>
      <Icon size={13} aria-hidden="true" />
      {label}
    </span>
  );
}

function EventRow({ event }: { event: LogEvent }) {
  const { Icon } = SOURCE_META[event.source];
  return (
    <article className="event-row">
      <div className={`event-mark mark-${event.source}`} aria-hidden="true">
        <Icon size={16} />
      </div>
      <div className="event-copy">
        <div className="event-title-line">
          <span className="event-title">{eventLabel(event.eventType)}</span>
          <SourcePill source={event.source} />
        </div>
        <p className="event-meta">
          <span>{event.actor}</span>
          <span className="meta-dot">/</span>
          <span>{event.asset}</span>
          {event.sourceIp && <span className="meta-ip">{event.sourceIp}</span>}
        </p>
        {event.detail && <p className="event-detail">{event.detail}</p>}
      </div>
      <div className="event-right">
        <time dateTime={event.timestamp}>{formatUtc(event.timestamp)}</time>
        <span className={`outcome outcome-${event.outcome.toLowerCase()}`}>{event.outcome}</span>
      </div>
    </article>
  );
}

function FindingCard({
  finding,
  selected,
  onSelect,
}: {
  finding: LogFinding;
  selected?: boolean;
  onSelect?: () => void;
}) {
  return (
    <button
      className={`finding-card ${selected ? "finding-selected" : ""}`}
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className={`risk-marker risk-${finding.severity}`} aria-hidden="true">
        <AlertTriangle size={15} />
      </span>
      <span className="finding-content">
        <span className="finding-overline">{finding.ruleId} <span>·</span> {finding.severity} priority</span>
        <span className="finding-title">{finding.title}</span>
        <span className="finding-summary">{finding.summary}</span>
        <span className="finding-evidence">{finding.evidenceIds.length} evidence event{finding.evidenceIds.length === 1 ? "" : "s"} <span>·</span> {formatUtc(finding.endedAt)}</span>
      </span>
      <span className="finding-score" aria-label={`Risk score ${finding.score} out of 100`}>{finding.score}<small>/100</small></span>
    </button>
  );
}

function DashboardMark() {
  return (
    <div className="brand-lockup">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M16 3.5 26 7v8.3c0 6.3-4.1 10.8-10 13.2-5.9-2.4-10-6.9-10-13.2V7l10-3.5Z" />
          <path d="M8.5 16h4l2.1-4 3.1 8 2-4h3.8" />
          <circle cx="8.5" cy="16" r="1" />
          <circle cx="23.5" cy="16" r="1" />
        </svg>
      </span>
      <span className="brand-name">Log<span>Watch</span></span>
      <span className="brand-version">CAPSTONE</span>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [events, setEvents] = useState<LogEvent[]>(SAMPLE_EVENTS);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [severityFilter, setSeverityFilter] = useState<"all" | FindingSeverity>("all");
  const [search, setSearch] = useState("");
  const [datasetName, setDatasetName] = useState("Synthetic training dataset");
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>({
    tone: "info",
    text: "Fictional training data is active. Imported files stay in this browser session.",
  });
  const fileInput = useRef<HTMLInputElement>(null);

  const findings = useMemo(() => correlateEvents(events), [events]);
  const orderedEvents = useMemo(
    () => [...events].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)),
    [events],
  );
  const filteredEvents = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orderedEvents.filter((event) => {
      const matchesSource = sourceFilter === "all" || event.source === sourceFilter;
      const searchable = [event.id, event.source, event.eventType, event.actor, event.asset, event.sourceIp, event.destinationIp, event.detail]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesSource && (!needle || searchable.includes(needle));
    });
  }, [orderedEvents, search, sourceFilter]);
  const filteredFindings = findings.filter((finding) => severityFilter === "all" || finding.severity === severityFilter);
  const activeFinding = filteredFindings.find((finding) => finding.id === activeFindingId) ?? filteredFindings[0];
  const sourceCounts = events.reduce<Record<LogSource, number>>(
    (counts, event) => ({ ...counts, [event.source]: counts[event.source] + 1 }),
    { identity: 0, endpoint: 0, network: 0, cloud: 0 },
  );
  const highPriorityCount = findings.filter((finding) => finding.severity === "high").length;
  const latestTimestamp = orderedEvents[0]?.timestamp;

  const timeline = useMemo(() => {
    if (events.length === 0) return [];
    const timestamps = events.map((event) => Date.parse(event.timestamp));
    const first = Math.floor(Math.min(...timestamps) / 3_600_000) * 3_600_000;
    const last = Math.max(...timestamps);
    const span = Math.max(last - first + 3_600_000, 3_600_000);
    const buckets = Array.from({ length: 8 }, (_, index) => ({
      label: new Intl.DateTimeFormat("en", { timeZone: "UTC", hour: "2-digit", hour12: false }).format(new Date(first + (span * index) / 8)),
      count: 0,
    }));
    for (const timestamp of timestamps) {
      const index = Math.min(7, Math.floor(((timestamp - first) / span) * 8));
      buckets[index].count += 1;
    }
    return buckets;
  }, [events]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setNotice({ tone: "error", text: "That file is over the 5 MiB limit. The current dataset is unchanged." });
      return;
    }
    try {
      const parsed = parseLogContent(file.name, await file.text());
      setEvents(parsed);
      setDatasetName(file.name);
      setView("overview");
      setSourceFilter("all");
      setSearch("");
      setActiveFindingId(null);
      setNotice({ tone: "success", text: `${parsed.length.toLocaleString()} events validated locally from ${file.name}. No upload was made.` });
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "The file could not be read. The current dataset is unchanged." });
    }
  }

  function resetSample() {
    setEvents(SAMPLE_EVENTS);
    setDatasetName("Synthetic training dataset");
    setSourceFilter("all");
    setSeverityFilter("all");
    setSearch("");
    setActiveFindingId(null);
    setView("overview");
    setNotice({ tone: "info", text: "The fictional training dataset has been restored in this browser session." });
  }

  function exportFindings() {
    const report = {
      generatedAt: new Date().toISOString(),
      dataset: datasetName,
      note: "Training output. Findings are deterministic review signals, not proof of compromise.",
      findings,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "logwatch-findings.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setNotice({ tone: "success", text: "Findings exported as JSON to your device." });
  }

  function selectView(nextView: View) {
    setView(nextView);
    setNotice({ tone: "info", text: "Analysis runs locally. Imported files are not uploaded or saved to a server." });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <DashboardMark />
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>Northstar Lab</strong><small>Training environment</small></span>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <nav className="side-nav" aria-label="Main navigation">
          <span className="nav-section-label">ANALYZE</span>
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button className={`nav-item ${view === id ? "nav-item-active" : ""}`} key={id} onClick={() => selectView(id)} type="button" aria-current={view === id ? "page" : undefined}>
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
              {id === "findings" && findings.length > 0 && <span className="nav-count">{findings.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-icon"><Shield size={15} aria-hidden="true" /></span>
            <div><strong>Local by design</strong><p>Logs stay in this browser tab.</p></div>
            <CheckCircle2 size={14} className="privacy-check" aria-hidden="true" />
          </div>
          <div className="sidebar-user">
            <span className="user-avatar">ST</span>
            <span><strong>Student analyst</strong><small>Capstone workspace</small></span>
            <span className="user-presence" aria-label="Active" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} aria-hidden="true" /><strong>{NAV_ITEMS.find((item) => item.id === view)?.label}</strong></div>
          <div className="topbar-actions">
            <span className="session-status"><span className="status-dot" /> Local session</span>
            <button className="icon-button" type="button" aria-label="No notifications" title="No new notifications"><Activity size={17} aria-hidden="true" /></button>
            <span className="topbar-divider" />
            <span className="topbar-date">{latestTimestamp ? formatUtc(latestTimestamp) : "No events"}</span>
          </div>
        </header>

        <div className="page-content">
          <div className={`notice notice-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"} aria-live="polite">
            <span className="notice-symbol" aria-hidden="true">{notice.tone === "error" ? "!" : notice.tone === "success" ? "✓" : "i"}</span>
            <span>{notice.text}</span>
            <button className="notice-dismiss" type="button" aria-label="Dismiss message" onClick={() => setNotice({ tone: "info", text: "Files are processed locally in this browser session." })}><X size={14} /></button>
          </div>

          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> SECURITY EVENT ANALYSIS <span className="eyebrow-date">· {events.length.toLocaleString()} RECORDS</span></div>
              <h1>{view === "overview" ? "See the signal in the noise." : view === "findings" ? "Evidence-linked detections." : "Event stream."}</h1>
              <p className="page-subtitle">{view === "overview" ? "Correlate identity, endpoint, network, and cloud activity. Every finding shows its evidence." : view === "findings" ? "Review deterministic training rules, linked events, and human-led next steps." : "Search and filter normalized events in a UTC timeline."}</p>
            </div>
            <div className="heading-actions">
              <button className="button button-quiet" type="button" onClick={resetSample}><Activity size={15} aria-hidden="true" /> Reset sample</button>
              <button className="button button-primary" type="button" onClick={() => fileInput.current?.click()}><Upload size={15} aria-hidden="true" /> Import logs</button>
              <input ref={fileInput} className="visually-hidden" type="file" accept=".csv,.json,text/csv,application/json" onChange={handleFileChange} aria-label="Import a CSV or JSON log file" />
            </div>
          </section>

          <section className="dataset-strip" aria-label="Active dataset">
            <div className="dataset-symbol"><FileText size={16} aria-hidden="true" /></div>
            <div className="dataset-details"><span>ACTIVE DATASET</span><strong>{datasetName}</strong></div>
            <span className="dataset-divider" />
            <span className="dataset-meta">{events.length.toLocaleString()} events</span>
            <span className="dataset-meta dataset-privacy"><Shield size={13} aria-hidden="true" /> Local-only</span>
            <button className="text-action" type="button" onClick={exportFindings}><ArrowDownToLine size={14} aria-hidden="true" /> Export findings</button>
          </section>

          {view === "overview" && (
            <>
              <section className="metric-grid" aria-label="Dataset summary">
                <article className="metric-card">
                  <div className="metric-top"><span className="metric-label">EVENTS ANALYZED</span><span className="metric-icon metric-icon-teal"><Activity size={16} /></span></div>
                  <div className="metric-value">{events.length.toLocaleString()}</div>
                  <div className="metric-foot"><span className="metric-accent">UTC timeline</span><span>·</span><span>4 source types</span></div>
                </article>
                <article className="metric-card">
                  <div className="metric-top"><span className="metric-label">FINDINGS TO REVIEW</span><span className="metric-icon metric-icon-lime"><ShieldAlert size={16} /></span></div>
                  <div className="metric-value">{findings.length.toString().padStart(2, "0")}</div>
                  <div className="metric-foot"><span className="metric-accent">{highPriorityCount} high priority</span><span>·</span><span>Deterministic rules</span></div>
                </article>
                <article className="metric-card">
                  <div className="metric-top"><span className="metric-label">SOURCE COVERAGE</span><span className="metric-icon metric-icon-violet"><Network size={16} /></span></div>
                  <div className="metric-value">{Object.values(sourceCounts).filter((count) => count > 0).length}<span className="metric-denominator">/4</span></div>
                  <div className="metric-foot"><span className="metric-accent">Identity · endpoint</span><span>·</span><span>Network · cloud</span></div>
                </article>
              </section>

              <section className="overview-grid">
                <article className="panel activity-panel">
                  <div className="panel-heading">
                    <div><span className="section-overline">EVENT VOLUME</span><h2>Activity timeline</h2></div>
                    <span className="panel-range">UTC <ChevronRight size={13} aria-hidden="true" /></span>
                  </div>
                  <div className="chart-summary"><strong>{events.length.toLocaleString()}</strong><span>events in this dataset</span><span className="chart-summary-dot" /><span>All sources</span></div>
                  <div className="bar-chart" role="img" aria-label="Event volume across eight time intervals">
                    {timeline.map((bucket, index) => {
                      const peak = Math.max(...timeline.map((item) => item.count), 1);
                      const height = bucket.count === 0 ? 6 : Math.max(15, (bucket.count / peak) * 100);
                      return <div className="chart-column" key={`${bucket.label}-${index}`}><div className={`chart-bar ${bucket.count === peak ? "chart-bar-peak" : ""}`} style={{ height: `${height}%` }} title={`${bucket.count} events`} /><span>{bucket.label}</span></div>;
                    })}
                  </div>
                  <div className="chart-legend"><span className="legend-dot" /> Event count <span className="chart-footnote">Sample times are fictional</span></div>
                </article>

                <article className="panel source-panel">
                  <div className="panel-heading">
                    <div><span className="section-overline">TELEMETRY MIX</span><h2>Sources in view</h2></div>
                    <span className="source-total">{events.length}</span>
                  </div>
                  <div className="source-list">
                    {(Object.keys(SOURCE_META) as LogSource[]).map((source) => {
                      const { label, Icon } = SOURCE_META[source];
                      const count = sourceCounts[source];
                      return <button className={`source-stat source-stat-${source}`} key={source} type="button" onClick={() => { setSourceFilter(source); setView("events"); }}>
                        <span className="source-stat-icon"><Icon size={15} aria-hidden="true" /></span><span className="source-stat-label">{label}</span><span className="source-stat-track"><span style={{ width: `${events.length ? (count / events.length) * 100 : 0}%` }} /></span><strong>{count}</strong>
                      </button>;
                    })}
                  </div>
                  <div className="source-note"><span className="source-note-dot" /> Four event families, one local analysis session</div>
                </article>
              </section>

              <section className="bottom-grid">
                <article className="panel feed-panel">
                  <div className="panel-heading feed-heading">
                    <div><span className="section-overline">LATEST ACTIVITY</span><h2>Recent events</h2></div>
                    <button className="inline-link" type="button" onClick={() => selectView("events")}>View event stream <ArrowRight size={14} /></button>
                  </div>
                  <div className="event-list">
                    {orderedEvents.slice(0, 5).map((event) => <EventRow event={event} key={event.id} />)}
                  </div>
                </article>
                <article className="panel findings-panel">
                  <div className="panel-heading feed-heading">
                    <div><span className="section-overline">RULE-BASED REVIEW</span><h2>Needs attention</h2></div>
                    <button className="inline-link" type="button" onClick={() => selectView("findings")}>All findings <ArrowRight size={14} /></button>
                  </div>
                  <div className="finding-list-compact">
                    {findings.slice(0, 3).map((finding) => (
                      <button className="compact-finding" key={finding.id} type="button" onClick={() => { setActiveFindingId(finding.id); selectView("findings"); }}>
                        <span className={`compact-severity compact-${finding.severity}`} />
                        <span><strong>{finding.title}</strong><small>{finding.ruleId} · score {finding.score}</small></span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    ))}
                    {findings.length === 0 && <div className="empty-state"><CheckCircle2 size={20} /><strong>No rule matches</strong><span>No training rule matched the current dataset.</span></div>}
                  </div>
                  <div className="method-note"><Shield size={13} aria-hidden="true" /> Scores prioritize review; they are not breach probabilities.</div>
                </article>
              </section>
            </>
          )}

          {view === "findings" && (
            <section className="findings-workspace">
              <div className="panel finding-results-panel">
                <div className="panel-heading">
                  <div><span className="section-overline">DETECTION QUEUE</span><h2>{filteredFindings.length} findings</h2></div>
                  <select className="filter-select" aria-label="Filter findings by priority" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as "all" | FindingSeverity)}>
                    <option value="all">All priority</option><option value="high">High only</option><option value="medium">Medium only</option>
                  </select>
                </div>
                <div className="detection-list">
                  {filteredFindings.map((finding) => <FindingCard key={finding.id} finding={finding} selected={activeFinding?.id === finding.id} onSelect={() => setActiveFindingId(finding.id)} />)}
                  {filteredFindings.length === 0 && <div className="empty-state"><CheckCircle2 size={20} /><strong>No findings in this view</strong><span>Try another priority filter or import a different training set.</span></div>}
                </div>
              </div>
              <aside className="panel evidence-panel">
                {activeFinding ? <>
                  <div className="evidence-topline"><span className={`priority-label priority-${activeFinding.severity}`}><span /> {activeFinding.severity} priority</span><span className="rule-id">{activeFinding.ruleId}</span></div>
                  <h2>{activeFinding.title}</h2>
                  <p className="evidence-summary">{activeFinding.summary}</p>
                  <div className="score-block"><div><span>REVIEW SCORE</span><strong>{activeFinding.score}<small>/100</small></strong></div><div className="score-track"><span style={{ width: `${activeFinding.score}%` }} /></div></div>
                  <div className="evidence-section"><span className="section-overline">WHY THIS MATCHED</span><p>{activeFinding.rationale}</p></div>
                  <div className="evidence-section"><span className="section-overline">LINKED EVIDENCE</span><div className="evidence-event-list">{activeFinding.evidenceIds.map((id) => {
                    const event = events.find((item) => item.id === id);
                    return <div className="evidence-event" key={id}><span className="evidence-event-dot" /><span><strong>{event ? eventLabel(event.eventType) : "Event"}</strong><small>{event?.actor ?? "Unknown actor"} · {event ? formatUtc(event.timestamp) : ""}</small></span><code>{id}</code></div>;
                  })}</div></div>
                  <div className="evidence-section response-section"><span className="section-overline">HUMAN-LED NEXT STEPS</span><ol>{activeFinding.responseSteps.map((step) => <li key={step}>{step}</li>)}</ol></div>
                  <p className="finding-disclaimer"><Shield size={13} aria-hidden="true" /> Training signal only. Verify evidence before acting.</p>
                </> : <div className="empty-state"><Shield size={21} /><strong>No finding selected</strong><span>Import or restore a sample dataset to begin.</span></div>}
              </aside>
            </section>
          )}

          {view === "events" && (
            <section className="panel event-workspace">
              <div className="panel-heading event-workspace-heading">
                <div><span className="section-overline">NORMALIZED RECORDS</span><h2>{filteredEvents.length} events shown</h2></div>
                <div className="event-tools">
                  <label className="search-field"><Search size={15} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search actor, asset, event…" aria-label="Search event records" /></label>
                  <label className="filter-wrap"><span className="visually-hidden">Filter event source</span><select className="filter-select" value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value as SourceFilter)}><option value="all">All sources</option><option value="identity">Identity</option><option value="endpoint">Endpoint</option><option value="network">Network</option><option value="cloud">Cloud</option></select></label>
                </div>
              </div>
              <div className="event-list event-list-full">
                {filteredEvents.map((event) => <EventRow event={event} key={event.id} />)}
                {filteredEvents.length === 0 && <div className="empty-state"><Search size={20} /><strong>No matching events</strong><span>Clear the search or select another event source.</span></div>}
              </div>
              <div className="event-footer"><span>Showing {filteredEvents.length} of {events.length} validated events</span><span><Shield size={12} aria-hidden="true" /> Times displayed in UTC</span></div>
            </section>
          )}

          <footer className="page-footer"><span><span className="footer-mark" /> LogWatch <span className="footer-separator">/</span> Defensive security training</span><span>Fictional data only <span className="footer-separator">·</span> No external scanning</span></footer>
        </div>
      </main>
    </div>
  );
}
