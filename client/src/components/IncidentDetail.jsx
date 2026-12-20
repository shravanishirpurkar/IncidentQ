import { useEffect, useState } from "react";
import {
  ArrowLeft, Clock3, FileClock, Pencil, Plus, Server, Trash2, UserRound, X
} from "lucide-react";
import { incidentsApi, getErrorMessage } from "../api/incidents.js";
import { formatDate, getSeverityTone, getStatusTone, STATUSES } from "../utils/incidents.js";

export default function IncidentDetail({ incidentId, refreshKey, onBack, onEdit, onDeleted, onPostmortem, onMutated, onToast }) {
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [updateText, setUpdateText] = useState("");
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    incidentsApi.get(incidentId, controller.signal)
      .then(setIncident)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [incidentId, refreshKey]);

  async function changeStatus(status) {
    setSavingStatus(true);
    try {
      const updated = await incidentsApi.setStatus(incidentId, status);
      setIncident(updated);
      onMutated();
      onToast("Incident status updated.");
    } catch (requestError) {
      onToast(getErrorMessage(requestError), "error");
    } finally {
      setSavingStatus(false);
    }
  }

  async function addUpdate(event) {
    event.preventDefault();
    const message = updateText.trim();
    if (!message) return;
    setSavingUpdate(true);
    try {
      const updated = await incidentsApi.addTimelineEntry(incidentId, message);
      setIncident(updated);
      onMutated();
      setUpdateText("");
      onToast("Timeline update added.");
    } catch (requestError) {
      onToast(getErrorMessage(requestError), "error");
    } finally {
      setSavingUpdate(false);
    }
  }

  async function removeIncident() {
    if (!window.confirm("Delete this incident? This action cannot be undone.")) return;
    setDeleting(true);
    try {
      await incidentsApi.remove(incidentId);
      onDeleted();
      onToast("Incident deleted.");
    } catch (requestError) {
      onToast(getErrorMessage(requestError), "error");
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="page-loading"><span className="spinner" /> Loading incident…</div>;
  }
  if (error || !incident) {
    return (
      <section className="error-panel">
        <div className="error-symbol"><X size={20} /></div>
        <h2>Couldn’t load this incident</h2>
        <p>{error || "The incident may have been deleted."}</p>
        <button className="button button-secondary" onClick={onBack}><ArrowLeft size={16} /> Back to incidents</button>
      </section>
    );
  }

  const timeline = [...(incident.timeline || [])].sort(
    (left, right) => new Date(right.timestamp) - new Date(left.timestamp)
  );

  return (
    <div className="detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> All incidents</button>
      <div className="detail-heading">
        <div>
          <div className="detail-kickers">
            <span className={`severity-pill severity-${getSeverityTone(incident.severity)}`}>{incident.severity}</span>
            <span className={`status-pill status-${getStatusTone(incident.status)}`}><span className="status-dot" />{incident.status}</span>
          </div>
          <h1>{incident.title}</h1>
          <p className="detail-subtitle">Created {formatDate(incident.createdAt)}</p>
        </div>
        <div className="detail-actions">
          {incident.status === "Resolved" && <button className="button button-secondary" onClick={() => onPostmortem(incident._id)}><FileClock size={15} /> Postmortem</button>}
          <button className="button button-secondary" onClick={() => onEdit(incident)}><Pencil size={15} /> Edit</button>
          <button className="button button-danger" onClick={removeIncident} disabled={deleting}><Trash2 size={15} /> Delete</button>
        </div>
      </div>
      <div className="detail-layout">
        <section className="detail-main">
          <article className="surface-card description-card">
            <div className="section-title"><span className="section-icon"><Server size={16} /></span><h2>Incident overview</h2></div>
            <p className="incident-description">{incident.description}</p>
            <div className="metadata-grid">
              <div><span className="meta-label">AFFECTED SERVICE</span><strong><Server size={14} />{incident.affectedService}</strong></div>
              <div><span className="meta-label">ASSIGNED ENGINEER</span><strong><UserRound size={14} />{incident.assignedEngineer}</strong></div>
              <div><span className="meta-label">CREATED</span><strong><Clock3 size={14} />{formatDate(incident.createdAt)}</strong></div>
              <div><span className="meta-label">RESOLVED</span><strong><Clock3 size={14} />{incident.resolvedAt ? formatDate(incident.resolvedAt) : "Not resolved"}</strong></div>
            </div>
          </article>
          <article className="surface-card timeline-card">
            <div className="section-title"><span className="section-icon"><Clock3 size={16} /></span><h2>Incident timeline</h2><span className="count-chip">{timeline.length}</span></div>
            <form className="timeline-composer" onSubmit={addUpdate}>
              <textarea value={updateText} onChange={(event) => setUpdateText(event.target.value)} rows={2} maxLength={2000} placeholder="Add an investigation update…" aria-label="Timeline update" />
              <div className="composer-footer"><span>Updates are timestamped automatically</span><button className="button button-primary button-small" disabled={savingUpdate || !updateText.trim()}>{savingUpdate ? <span className="spinner spinner-small" /> : <Plus size={15} />} Add update</button></div>
            </form>
            {timeline.length ? (
              <ol className="timeline-list">
                {timeline.map((entry) => (
                  <li className="timeline-entry" key={entry._id || `${entry.timestamp}-${entry.message}`}>
                    <span className={`timeline-marker timeline-${entry.type || "update"}`} />
                    <div className="timeline-content">
                      <p>{entry.message}</p>
                      <time dateTime={entry.timestamp}>{formatDate(entry.timestamp)}</time>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="muted-empty">No timeline activity yet.</p>}
          </article>
        </section>
        <aside className="detail-side">
          <section className="surface-card status-card">
            <div className="section-title"><h2>Current status</h2></div>
            <p className="side-hint">Move the incident through its response lifecycle.</p>
            <label className="visually-hidden" htmlFor="status-select">Incident status</label>
            <select id="status-select" className="status-select" value={incident.status} onChange={(event) => changeStatus(event.target.value)} disabled={savingStatus}>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            {savingStatus && <span className="saving-hint"><span className="spinner spinner-small" /> Saving status…</span>}
          </section>
          <section className="surface-card response-card">
            <div className="response-orb"><Clock3 size={17} /></div>
            <p className="eyebrow">RESPONSE RECORD</p>
            <h3>Keep the timeline current</h3>
            <p>Every status change and investigation note is saved as a timestamped event for the incident record.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
