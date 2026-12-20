import { useEffect, useState } from "react";
import { LoaderCircle, X } from "lucide-react";
import { SEVERITIES } from "../utils/incidents.js";

const EMPTY_FORM = {
  title: "",
  description: "",
  severity: "SEV-3",
  affectedService: "",
  assignedEngineer: ""
};

export default function IncidentForm({ incident, saving, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    setForm(incident ? {
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      affectedService: incident.affectedService,
      assignedEngineer: incident.assignedEngineer
    } : EMPTY_FORM);
  }, [incident]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="incident-form-title">
        <header className="modal-header">
          <div>
            <p className="eyebrow">{incident ? "INCIDENT DETAILS" : "NEW RECORD"}</p>
            <h2 id="incident-form-title">{incident ? "Edit incident" : "Create incident"}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close form" disabled={saving}>
            <X size={19} />
          </button>
        </header>
        <form className="incident-form" onSubmit={submit}>
          <label>
            Title
            <input name="title" value={form.title} onChange={updateField} required maxLength={200} placeholder="e.g. API latency above threshold" autoFocus />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={updateField} required maxLength={10000} rows={4} placeholder="What happened? Include impact and symptoms." />
          </label>
          <div className="form-grid">
            <label>
              Severity
              <select name="severity" value={form.severity} onChange={updateField}>
                {SEVERITIES.map((severity) => <option key={severity} value={severity}>{severity} · {severity.slice(-1) === "1" ? "Critical" : severity.slice(-1) === "2" ? "High" : severity.slice(-1) === "3" ? "Medium" : "Low"}</option>)}
              </select>
            </label>
            <label>
              Affected service
              <input name="affectedService" value={form.affectedService} onChange={updateField} required maxLength={200} placeholder="Payments API" />
            </label>
          </div>
          <label>
            Assigned engineer
            <input name="assignedEngineer" value={form.assignedEngineer} onChange={updateField} required maxLength={200} placeholder="Name or team" />
          </label>
          <footer className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving && <LoaderCircle size={16} className="spin" />}
              {incident ? "Save changes" : "Create incident"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
