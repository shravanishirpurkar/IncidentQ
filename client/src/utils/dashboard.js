import { SEVERITIES, STATUSES } from "./incidents.js";

export function formatMttr(minutes) {
  if (!Number.isFinite(minutes) || minutes < 0) return "—";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = minutes / 60;
  if (hours < 24) return `${hours < 10 ? hours.toFixed(1) : Math.round(hours)}h`;
  const days = hours / 24;
  return `${days < 10 ? days.toFixed(1) : Math.round(days)}d`;
}

export function normalizeDashboard(data = {}) {
  const severityMap = new Map((data.severityDistribution || []).map(({ severity, count }) => [severity, count]));
  const statusMap = new Map((data.statusDistribution || []).map(({ status, count }) => [status, count]));

  return {
    total: data.total ?? 0,
    open: data.open ?? 0,
    resolved: data.resolved ?? 0,
    critical: data.critical ?? 0,
    mttrMinutes: data.mttrMinutes ?? null,
    weeklyTrends: data.weeklyTrends || [],
    severityDistribution: SEVERITIES.map((severity) => ({
      severity,
      count: severityMap.get(severity) ?? 0
    })),
    statusDistribution: STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0
    })),
    recentIncidents: data.recentIncidents || []
  };
}

export const POSTMORTEM_FIELDS = [
  { key: "incidentSummary", title: "Incident summary", hint: "What happened and when?" },
  { key: "impactAssessment", title: "Impact assessment", hint: "Who or what was affected, and for how long?" },
  { key: "timeline", title: "Timeline", hint: "Key events and response actions." },
  { key: "rootCauseAnalysis", title: "Root cause analysis", hint: "What underlying condition caused the incident?" },
  { key: "contributingFactors", title: "Contributing factors", hint: "What made the incident more likely or severe?" },
  { key: "resolutionAndRecovery", title: "Resolution and recovery", hint: "How was service restored and verified?" },
  { key: "whatWentWell", title: "What went well", hint: "Which practices or systems helped?" },
  { key: "whatWentWrong", title: "What went wrong", hint: "What slowed response or increased impact?" },
  { key: "correctiveAndPreventiveActions", title: "Corrective and preventive actions", hint: "What actions will prevent recurrence?" },
  { key: "lessonsLearned", title: "Lessons learned", hint: "What should the team carry forward?" }
];
