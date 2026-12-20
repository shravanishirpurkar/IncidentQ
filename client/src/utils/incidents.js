export const SEVERITIES = ["SEV-1", "SEV-2", "SEV-3", "SEV-4"];
export const STATUSES = ["Open", "Investigating", "Identified", "Monitoring", "Resolved"];

export const SEVERITY_LABELS = {
  "SEV-1": "Critical",
  "SEV-2": "High",
  "SEV-3": "Medium",
  "SEV-4": "Low"
};

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function relativeTime(value, now = Date.now()) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Unknown time";
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

export function buildIncidentParams({ search, severity, status, sort }) {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (severity) params.severity = severity;
  if (status) params.status = status;
  if (sort) params.sort = sort;
  return params;
}

export function getStatusTone(status) {
  return {
    Open: "open",
    Investigating: "investigating",
    Identified: "identified",
    Monitoring: "monitoring",
    Resolved: "resolved"
  }[status] || "open";
}

export function getSeverityTone(severity) {
  return {
    "SEV-1": "critical",
    "SEV-2": "high",
    "SEV-3": "medium",
    "SEV-4": "low"
  }[severity] || "low";
}
