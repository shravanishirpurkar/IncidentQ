import Incident from "../models/Incident.js";
import HttpError from "../utils/HttpError.js";

const SEVERITY_ORDER = { "SEV-1": 1, "SEV-2": 2, "SEV-3": 3, "SEV-4": 4 };
const INCIDENT_FIELDS = [
  "title",
  "description",
  "severity",
  "status",
  "affectedService",
  "assignedEngineer"
];
const EDITABLE_INCIDENT_FIELDS = INCIDENT_FIELDS.filter((field) => field !== "status");

function pickFields(data, allowedFields) {
  return Object.fromEntries(
    Object.entries(data).filter(([field]) => allowedFields.includes(field))
  );
}

export function applyStatusTransition(incident, status, now = new Date()) {
  if (incident.status === status) return false;

  incident.status = status;
  incident.resolvedAt = status === "Resolved" ? now : null;
  incident.timeline.push({
    type: "status",
    message: `Status changed to ${status}`,
    status,
    timestamp: now
  });
  return true;
}

export function buildPostmortemTemplate(incident) {
  const incidentTimeline = incident.timeline
    .map(({ timestamp, message }) => `${new Date(timestamp).toISOString()} — ${message}`)
    .join("\n");

  return {
    incidentSummary: `${incident.title}\n${incident.description}`,
    impactAssessment: `Affected service: ${incident.affectedService}\nSeverity: ${incident.severity}`,
    timeline: incidentTimeline,
    rootCauseAnalysis: "",
    contributingFactors: "",
    resolutionAndRecovery: incident.resolvedAt
      ? `Resolved at ${new Date(incident.resolvedAt).toISOString()}`
      : "",
    whatWentWell: "",
    whatWentWrong: "",
    correctiveAndPreventiveActions: "",
    lessonsLearned: ""
  };
}

export async function listIncidents({ search, severity, status, sort = "newest" }) {
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (search) filter.$text = { $search: search };

  let query = Incident.find(filter);
  if (sort === "oldest") query = query.sort({ createdAt: 1 });
  else if (sort === "severity") query = query.sort({ createdAt: -1 });
  else query = query.sort({ createdAt: -1 });

  const incidents = await query.exec();
  if (sort === "severity") {
    incidents.sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]);
  }
  return incidents;
}

export async function createIncident(data) {
  const incident = new Incident(pickFields(data, INCIDENT_FIELDS));
  const initialStatus = incident.status;
  incident.timeline.push({
    type: "created",
    message: `Incident created with status ${initialStatus}`,
    status: initialStatus
  });
  if (initialStatus === "Resolved") incident.resolvedAt = new Date();
  return incident.save();
}

export async function getIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new HttpError(404, "Incident not found");
  return incident;
}

export async function updateIncident(id, changes) {
  const incident = await getIncident(id);
  Object.assign(incident, pickFields(changes, EDITABLE_INCIDENT_FIELDS));
  return incident.save();
}

export async function changeIncidentStatus(id, status) {
  const incident = await getIncident(id);
  applyStatusTransition(incident, status);
  return incident.save();
}

export async function addTimelineEntry(id, message) {
  const incident = await getIncident(id);
  incident.timeline.push({ type: "update", message, status: incident.status });
  return incident.save();
}

export async function deleteIncident(id) {
  const incident = await Incident.findByIdAndDelete(id);
  if (!incident) throw new HttpError(404, "Incident not found");
}
