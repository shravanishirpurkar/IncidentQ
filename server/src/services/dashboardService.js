import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from "../constants/incident.js";
import Incident from "../models/Incident.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDayStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

export function buildDashboardPipeline(now = new Date()) {
  const today = utcDayStart(now);
  const weekStart = new Date(today.getTime() - 6 * DAY_MS);
  const tomorrow = new Date(today.getTime() + DAY_MS);

  return [
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              open: {
                $sum: { $cond: [{ $ne: ["$status", "Resolved"] }, 1, 0] }
              },
              resolved: {
                $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
              },
              critical: {
                $sum: { $cond: [{ $eq: ["$severity", "SEV-1"] }, 1, 0] }
              }
            }
          }
        ],
        mttr: [
          {
            $match: {
              status: "Resolved",
              resolvedAt: { $type: "date" },
              createdAt: { $type: "date" }
            }
          },
          {
            $group: {
              _id: null,
              averageMilliseconds: {
                $avg: { $subtract: ["$resolvedAt", "$createdAt"] }
              }
            }
          }
        ],
        severityDistribution: [
          { $group: { _id: "$severity", count: { $sum: 1 } } }
        ],
        statusDistribution: [
          { $group: { _id: "$status", count: { $sum: 1 } } }
        ],
        weeklyTrends: [
          { $match: { createdAt: { $gte: weekStart, $lt: tomorrow } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: "UTC"
                }
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ],
        recentIncidents: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              title: 1,
              severity: 1,
              status: 1,
              affectedService: 1,
              assignedEngineer: 1,
              createdAt: 1,
              resolvedAt: 1
            }
          }
        ]
      }
    }
  ];
}

export function formatDashboardAnalytics(
  [facets = {}],
  now = new Date()
) {
  const summary = facets.summary?.[0] ?? {};
  const averageMilliseconds = facets.mttr?.[0]?.averageMilliseconds;
  const dailyCounts = new Map(
    (facets.weeklyTrends ?? []).map(({ _id, count }) => [_id, count])
  );
  const today = utcDayStart(now);
  const trends = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getTime() - (6 - index) * DAY_MS);
    const key = formatDay(date);
    return { date: key, count: dailyCounts.get(key) ?? 0 };
  });

  const severityCounts = new Map(
    (facets.severityDistribution ?? []).map(({ _id, count }) => [_id, count])
  );
  const statusCounts = new Map(
    (facets.statusDistribution ?? []).map(({ _id, count }) => [_id, count])
  );

  return {
    total: summary.total ?? 0,
    open: summary.open ?? 0,
    resolved: summary.resolved ?? 0,
    critical: summary.critical ?? 0,
    mttrMinutes:
      Number.isFinite(averageMilliseconds) && averageMilliseconds >= 0
        ? Math.round((averageMilliseconds / 60000) * 100) / 100
        : null,
    weeklyTrends: trends,
    severityDistribution: INCIDENT_SEVERITIES.map((severity) => ({
      severity,
      count: severityCounts.get(severity) ?? 0
    })),
    statusDistribution: INCIDENT_STATUSES.map((status) => ({
      status,
      count: statusCounts.get(status) ?? 0
    })),
    recentIncidents: facets.recentIncidents ?? []
  };
}

export async function getDashboardAnalytics(now = new Date()) {
  const facets = await Incident.aggregate(buildDashboardPipeline(now)).exec();
  return formatDashboardAnalytics(facets, now);
}
