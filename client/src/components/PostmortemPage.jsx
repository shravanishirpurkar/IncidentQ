import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, BookOpenCheck, Check, FileClock, LoaderCircle, Save } from "lucide-react";
import { getErrorMessage, incidentsApi, postmortemsApi } from "../api/incidents.js";
import { formatDate, getSeverityTone } from "../utils/incidents.js";
import { POSTMORTEM_FIELDS } from "../utils/dashboard.js";

const emptySections = Object.fromEntries(POSTMORTEM_FIELDS.map(({ key }) => [key, ""]));

export default function PostmortemPage({ selectedIncidentId, onToast }) {
  const [resolvedIncidents, setResolvedIncidents] = useState([]);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || "");
  const [postmortem, setPostmortem] = useState(null);
  const [sections, setSections] = useState(emptySections);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoadingList(true);
    incidentsApi.list({ status: "Resolved", sort: "newest" }, controller.signal)
      .then((items) => {
        setResolvedIncidents(items);
        if (selectedIncidentId && items.some((item) => item._id === selectedIncidentId)) {
          setIncidentId(selectedIncidentId);
        } else if (incidentId && !items.some((item) => item._id === incidentId)) {
          setIncidentId("");
          setPostmortem(null);
          setSections(emptySections);
        }
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingList(false);
      });
    return () => controller.abort();
  }, [selectedIncidentId]);

  useEffect(() => {
    if (!incidentId) {
      setPostmortem(null);
      setSections(emptySections);
      return undefined;
    }

    const controller = new AbortController();
    setLoadingReport(true);
    setError("");
    setPostmortem(null);
    setSections(emptySections);
    postmortemsApi.get(incidentId, controller.signal)
      .then((report) => {
        setPostmortem(report);
        setSections(Object.fromEntries(POSTMORTEM_FIELDS.map(({ key }) => [key, report[key] || ""])));
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          if (requestError.response?.status !== 404) setError(getErrorMessage(requestError));
          else setError("");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingReport(false);
      });
    return () => controller.abort();
  }, [incidentId]);

  const incident = resolvedIncidents.find((item) => item._id === incidentId);

  async function generateReport() {
    setCreating(true);
    setError("");
    try {
      const report = await postmortemsApi.create(incidentId);
      setPostmortem(report);
      setSections(Object.fromEntries(POSTMORTEM_FIELDS.map(({ key }) => [key, report[key] || ""])));
      onToast("Postmortem template created from the resolved incident.");
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(message);
      onToast(message, "error");
    } finally {
      setCreating(false);
    }
  }

  async function saveReport(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await postmortemsApi.update(incidentId, sections);
      setPostmortem(updated);
      setSavedAt(updated.updatedAt);
      onToast("Postmortem saved.");
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(message);
      onToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="postmortem-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow heading-eyebrow"><span className="heading-dot" /> LEARN FROM EVERY INCIDENT</div>
          <h1>Postmortems</h1>
          <p className="page-description">Capture findings and turn incidents into lasting improvements.</p>
        </div>
      </section>

      <section className="postmortem-layout">
        <aside className="surface-card postmortem-picker">
          <div className="picker-heading"><FileClock size={17} /><div><h2>Resolved incidents</h2><p>Choose an incident to review</p></div></div>
          {loadingList ? <div className="picker-state"><span className="spinner" /> Loading…</div> :
            resolvedIncidents.length === 0 ? <div className="picker-empty"><BookOpenCheck size={19} /><span>No resolved incidents yet. Resolve an incident to create its postmortem.</span></div> :
            <div className="resolved-list">
              {resolvedIncidents.map((item) => (
                <button className={`resolved-item ${item._id === incidentId ? "resolved-item-active" : ""}`} key={item._id} onClick={() => setIncidentId(item._id)}>
                  <span className={`severity-pill severity-${getSeverityTone(item.severity)}`}>{item.severity}</span>
                  <strong>{item.title}</strong>
                  <small>{item.affectedService} · {formatDate(item.resolvedAt)}</small>
                  <ArrowRight size={14} className="resolved-arrow" />
                </button>
              ))}
            </div>}
        </aside>

        <section className="surface-card postmortem-editor">
          {!incidentId ? (
            <div className="postmortem-placeholder"><div className="empty-icon"><BookOpenCheck size={22} /></div><h2>Select a resolved incident</h2><p>Its postmortem will appear here. A template can be generated from the incident description and timeline.</p></div>
          ) : loadingReport ? (
            <div className="postmortem-placeholder"><span className="spinner" /><p>Loading postmortem…</p></div>
          ) : error ? (
            <div className="postmortem-placeholder"><div className="error-symbol"><AlertTriangle size={19} /></div><h2>Unable to load postmortem</h2><p>{error}</p></div>
          ) : !postmortem ? (
            <div className="postmortem-placeholder">
              <div className="empty-icon"><FileClock size={22} /></div>
              <h2>No postmortem yet</h2>
              <p>Start with a structured draft using the incident summary, service impact, resolution, and recorded timeline.</p>
              <button className="button button-primary" onClick={generateReport} disabled={creating}>{creating ? <LoaderCircle size={15} className="spin" /> : <BookOpenCheck size={15} />} Generate template</button>
            </div>
          ) : (
            <>
              <header className="editor-header">
                <div><p className="eyebrow">POSTMORTEM REPORT</p><h2>{incident?.title || "Incident review"}</h2><p>{incident?.affectedService} · Resolved {formatDate(incident?.resolvedAt)}</p></div>
                <div className="editor-save-state">{savedAt && <span><Check size={13} /> Saved {formatDate(savedAt)}</span>}<button className="button button-primary" form="postmortem-form" disabled={saving}>{saving ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />} Save report</button></div>
              </header>
              <form id="postmortem-form" className="postmortem-form" onSubmit={saveReport}>
                {POSTMORTEM_FIELDS.map(({ key, title, hint }, index) => (
                  <label className="postmortem-field" key={key}>
                    <span className="field-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="field-copy"><strong>{title}</strong><small>{hint}</small>
                      <textarea value={sections[key]} onChange={(event) => {
                        setSections((current) => ({ ...current, [key]: event.target.value }));
                        setSavedAt("");
                      }} rows={key === "timeline" || key === "correctiveAndPreventiveActions" ? 5 : 3} maxLength={20000} />
                    </span>
                  </label>
                ))}
                <footer className="editor-footer">
                  <span>{savedAt ? "All changes saved" : "Remember to save your changes"}</span>
                  <button className="button button-primary" disabled={saving}>{saving ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />} Save report</button>
                </footer>
              </form>
            </>
          )}
        </section>
      </section>
      {error && incidentId && <div className="inline-warning postmortem-warning"><AlertTriangle size={15} />{error}</div>}
    </div>
  );
}
