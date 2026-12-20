import test from "node:test";
import assert from "node:assert/strict";
import {
  formatMttr,
  normalizeDashboard,
  POSTMORTEM_FIELDS
} from "../src/utils/dashboard.js";

test("dashboard normalization fills every supported distribution category", () => {
  const result = normalizeDashboard({
    total: 3,
    open: 1,
    resolved: 2,
    critical: 1,
    mttrMinutes: 45.5,
    severityDistribution: [{ severity: "SEV-1", count: 1 }],
    statusDistribution: [{ status: "Resolved", count: 2 }],
    weeklyTrends: [{ date: "2026-12-19", count: 1 }],
    recentIncidents: [{ _id: "a1" }]
  });

  assert.equal(result.total, 3);
  assert.equal(result.severityDistribution.length, 4);
  assert.deepEqual(result.severityDistribution.map(({ count }) => count), [1, 0, 0, 0]);
  assert.equal(result.statusDistribution.length, 5);
  assert.deepEqual(result.statusDistribution.map(({ count }) => count), [0, 0, 0, 0, 2]);
  assert.equal(result.weeklyTrends[0].count, 1);
  assert.equal(result.recentIncidents[0]._id, "a1");
});

test("MTTR display handles minutes, hours, days, and absent values", () => {
  assert.equal(formatMttr(42), "42m");
  assert.equal(formatMttr(90), "1.5h");
  assert.equal(formatMttr(1440), "1.0d");
  assert.equal(formatMttr(null), "—");
  assert.equal(formatMttr(-1), "—");
});

test("postmortem editor exposes all ten requested sections", () => {
  assert.equal(POSTMORTEM_FIELDS.length, 10);
  assert.deepEqual(
    POSTMORTEM_FIELDS.map(({ key }) => key),
    [
      "incidentSummary",
      "impactAssessment",
      "timeline",
      "rootCauseAnalysis",
      "contributingFactors",
      "resolutionAndRecovery",
      "whatWentWell",
      "whatWentWrong",
      "correctiveAndPreventiveActions",
      "lessonsLearned"
    ]
  );
});
