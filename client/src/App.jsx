import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownUp, Bell, ChevronDown, CircleDot,
  Command, FileClock, Filter, LayoutDashboard, ListFilter, Plus, Search,
  ShieldAlert, Siren, X
} from "lucide-react";
import IncidentDetail from "./components/IncidentDetail.jsx";
import IncidentForm from "./components/IncidentForm.jsx";
import PostmortemPage from "./components/PostmortemPage.jsx";
import Toast from "./components/Toast.jsx";
import { getErrorMessage, incidentsApi } from "./api/incidents.js";
import {
  buildIncidentParams, formatDate, getSeverityTone, getStatusTone,
  relativeTime, SEVERITIES, SEVERITY_LABELS, STATUSES
} from "./utils/incidents.js";

const Dashboard = lazy(() => import("./components/Dashboard.jsx"));

function IncidentRow({ incident, onOpen }) {
  return (
    <tr
      className="incident-row"
      tabIndex={0}
      onClick={() => onOpen(incident._id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(incident._id);
        }
      }}
      aria-label={`Open ${incident.title}`}
    >
      <td className="incident-title-cell">
        <div className={`incident-icon icon-${getSeverityTone(incident.severity)}`}>
          {incident.severity === "SEV-1" ? <Siren size={16} /> : <Activity size={16} />}
        </div>
        <div className="incident-title-copy">
          <strong>{incident.title}</strong>
          <span>{incident.affectedService}</span>
        </div>
      </td>
      <td><span className={`severity-pill severity-${getSeverityTone(incident.severity)}`}>{incident.severity}<span className="severity-label"> · {SEVERITY_LABELS[incident.severity]}</span></span></td>
      <td><span className={`status-pill status-${getStatusTone(incident.status)}`}><span className="status-dot" />{incident.status}</span></td>
      <td className="assignee-cell"><span className="avatar">{(incident.assignedEngineer || "?").slice(0, 1).toUpperCase()}</span><span>{incident.assignedEngineer}</span></td>
      <td className="date-cell" title={formatDate(incident.createdAt)}>{relativeTime(incident.createdAt)}</td>
      <td className="row-chevron"><ChevronDown size={16} /></td>
    </tr>
  );
}

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [formIncident, setFormIncident] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [postmortemIncidentId, setPostmortemIncidentId] = useState("");
  const [toast, setToast] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const params = useMemo(
    () => buildIncidentParams({ search, severity, status, sort }),
    [search, severity, status, sort]
  );

  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setLoadError("");
      incidentsApi.list(params, controller.signal)
        .then(setIncidents)
        .catch((error) => {
          if (error.name !== "CanceledError") setLoadError(getErrorMessage(error));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, search ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [params, refreshKey, search]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  function openCreateForm() {
    setFormIncident(null);
    setFormOpen(true);
  }

  function openEditForm(incident) {
    setFormIncident(incident);
    setFormOpen(true);
  }

  async function saveIncident(form) {
    setSaving(true);
    try {
      if (formIncident) {
        await incidentsApi.update(formIncident._id, form);
        notify("Incident details saved.");
      } else {
        const created = await incidentsApi.create(form);
        notify("Incident created.");
        setDetailId(created._id);
        setActivePage("incidents");
      }
      setFormOpen(false);
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setSeverity("");
    setStatus("");
    setSort("newest");
  }

  const hasFilters = Boolean(search || severity || status || sort !== "newest");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setDetailId(null); setActivePage("dashboard"); }}>
          <span className="brand-mark"><Activity size={19} strokeWidth={2.2} /></span>
          <span className="brand-word">incident<span>iq</span></span>
          <span className="brand-version">WORKSPACE</span>
        </a>
        <div className="workspace-selector">
          <span className="workspace-avatar">E</span>
          <span className="workspace-copy"><strong>Engineering</strong><small>Workspace</small></span>
          <ChevronDown size={15} className="workspace-chevron" />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={`nav-item ${activePage === "dashboard" ? "nav-item-active" : ""}`} onClick={() => { setActivePage("dashboard"); setDetailId(null); }}>
            <LayoutDashboard size={17} /><span>Overview</span>
          </button>
          <button className={`nav-item ${activePage === "incidents" ? "nav-item-active" : ""}`} onClick={() => { setActivePage("incidents"); setDetailId(null); }}>
            <ListFilter size={17} /><span>Incidents</span><span className="nav-count">{incidents.length}</span>
          </button>
          <button className={`nav-item ${activePage === "postmortems" ? "nav-item-active" : ""}`} onClick={() => { setActivePage("postmortems"); setDetailId(null); setPostmortemIncidentId(""); }}>
            <FileClock size={17} /><span>Postmortems</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-status"><span className="pulse-dot" /> Incident response workspace</div>
          <div className="user-profile">
            <div className="profile-avatar">IQ</div>
            <div className="profile-copy"><strong>IncidentIQ</strong><span>Operations</span></div>
            <button className="icon-button profile-menu" onClick={() => notify("Incident notifications are not configured yet.")} aria-label="Show notification status"><Bell size={16} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{detailId ? "Incident details" : activePage === "dashboard" ? "Overview" : activePage === "postmortems" ? "Postmortems" : "Incidents"}</strong></div>
          <div className="topbar-right">
            <span className="system-status"><span className="pulse-dot" /> Response workspace</span>
            <span className="topbar-divider" />
            <button className="help-shortcut" type="button" onClick={() => notify("Use the search and filters to find incidents.")}><Command size={14} /> Help</button>
          </div>
        </header>

        <div className="content-area">
          {activePage === "dashboard" ? (
            <Suspense fallback={<div className="dashboard-loading"><span className="spinner" /> Loading analytics…</div>}>
              <Dashboard
                refreshKey={refreshKey}
                onOpenIncident={(id) => {
                  if (!id) {
                    setActivePage("incidents");
                    setDetailId(null);
                  } else {
                    setActivePage("incidents");
                    setDetailId(id);
                  }
                }}
                onToast={notify}
              />
            </Suspense>
          ) : activePage === "postmortems" ? (
            <PostmortemPage selectedIncidentId={postmortemIncidentId} onToast={notify} />
          ) : detailId ? (
            <IncidentDetail
              incidentId={detailId}
              refreshKey={refreshKey}
              onBack={() => setDetailId(null)}
              onEdit={openEditForm}
              onDeleted={() => { setDetailId(null); refresh(); }}
              onPostmortem={(id) => { setPostmortemIncidentId(id); setActivePage("postmortems"); setDetailId(null); }}
              onMutated={refresh}
              onToast={notify}
            />
          ) : (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow heading-eyebrow"><span className="heading-dot" /> INCIDENT RESPONSE</div>
                  <h1>Incidents</h1>
                  <p className="page-description">Track, investigate, and resolve production incidents.</p>
                </div>
                <button className="button button-primary create-button" onClick={openCreateForm}><Plus size={17} strokeWidth={2.4} /> Create incident</button>
              </section>

              <section className="surface-card incident-list-card">
                <div className="list-toolbar">
                  <div className="list-heading">
                    <div className="list-heading-icon"><ShieldAlert size={17} /></div>
                    <div><h2>All incidents</h2><p>{loading ? "Updating incident log…" : `${incidents.length} ${incidents.length === 1 ? "incident" : "incidents"} found`}</p></div>
                  </div>
                  <div className="toolbar-actions">
                    <label className="search-box">
                      <Search size={16} />
                      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents…" aria-label="Search incidents" />
                      {search && <button className="search-clear" onClick={() => setSearch("")} aria-label="Clear search"><X size={14} /></button>}
                    </label>
                    <label className="filter-control">
                      <Filter size={15} />
                      <select value={severity} onChange={(event) => setSeverity(event.target.value)} aria-label="Filter by severity">
                        <option value="">All severity</option>
                        {SEVERITIES.map((value) => <option key={value} value={value}>{value} · {SEVERITY_LABELS[value]}</option>)}
                      </select>
                      <ChevronDown size={14} />
                    </label>
                    <label className="filter-control status-filter">
                      <CircleDot size={15} />
                      <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
                        <option value="">All status</option>
                        {STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
                      </select>
                      <ChevronDown size={14} />
                    </label>
                    <label className="sort-control">
                      <ArrowDownUp size={15} />
                      <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort incidents">
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="severity">Severity</option>
                      </select>
                    </label>
                  </div>
                </div>
                <div className="table-scroll">
                  <table className="incident-table">
                    <thead><tr><th>INCIDENT</th><th>SEVERITY</th><th>STATUS</th><th>ASSIGNEE</th><th>CREATED</th><th /></tr></thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="6"><div className="table-state"><span className="spinner" /> Loading incidents…</div></td></tr>
                      ) : loadError ? (
                        <tr><td colSpan="6"><div className="table-state table-error"><AlertTriangle size={18} /><div><strong>Unable to load incidents</strong><span>{loadError}</span><button className="text-button" onClick={refresh}>Try again</button></div></div></td></tr>
                      ) : incidents.length === 0 ? (
                        <tr><td colSpan="6">
                          <div className="empty-state">
                            <div className="empty-icon"><FileClock size={22} /></div>
                            <h3>{hasFilters ? "No matching incidents" : "No incidents yet"}</h3>
                            <p>{hasFilters ? "Try adjusting your search or filters to find what you’re looking for." : "Create your first incident to start tracking an investigation."}</p>
                            {hasFilters ? <button className="button button-secondary" onClick={clearFilters}>Clear filters</button> : <button className="button button-primary" onClick={openCreateForm}><Plus size={15} /> Create incident</button>}
                          </div>
                        </td></tr>
                      ) : incidents.map((incident) => <IncidentRow key={incident._id} incident={incident} onOpen={setDetailId} />)}
                    </tbody>
                  </table>
                </div>
                <footer className="list-footer">
                  <span><span className="footer-live-dot" /> Live incident data</span>
                  <span>Sorted by <strong>{sort === "newest" ? "most recent" : sort === "oldest" ? "oldest" : "severity"}</strong></span>
                </footer>
              </section>
              <p className="page-footnote"><span className="pulse-dot" /> Incident status and timeline are updated from the response record.</p>
            </>
          )}
        </div>
      </main>

      {formOpen && <IncidentForm incident={formIncident} saving={saving} onClose={() => setFormOpen(false)} onSubmit={saveIncident} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
