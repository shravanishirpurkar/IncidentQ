import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Incident from "../src/models/Incident.js";
import { createApp } from "../src/app.js";
import {
  buildDashboardPipeline,
  formatDashboardAnalytics
} from "../src/services/dashboardService.js";

const frozenNow = new Date("2026-12-19T18:00:00.000Z");

test("dashboard pipeline computes metrics from incidents and MTTR only from resolved incidents", () => {
  const pipeline = buildDashboardPipeline(frozenNow);
  const facets = pipeline[0].$facet;

  assert.ok(facets.summary);
  assert.deepEqual(facets.mttr[0].$match, {
    status: "Resolved",
    resolvedAt: { $type: "date" },
    createdAt: { $type: "date" }
  });
  assert.equal(facets.mttr[1].$group.averageMilliseconds.$avg.$subtract[0], "$resolvedAt");
  assert.equal(facets.weeklyTrends[0].$match.createdAt.$gte.toISOString(), "2026-12-13T00:00:00.000Z");
  assert.equal(facets.weeklyTrends[0].$match.createdAt.$lt.toISOString(), "2026-12-20T00:00:00.000Z");
  assert.equal(facets.recentIncidents[1].$limit, 5);
});

test("dashboard formatting returns seven UTC days, complete distributions, and MTTR in minutes", () => {
  const result = formatDashboardAnalytics(
    [{
      summary: [{ total: 4, open: 2, resolved: 2, critical: 1 }],
      mttr: [{ averageMilliseconds: 90 * 60 * 1000 }],
      severityDistribution: [{ _id: "SEV-1", count: 1 }, { _id: "SEV-3", count: 3 }],
      statusDistribution: [{ _id: "Open", count: 1 }, { _id: "Resolved", count: 2 }],
      weeklyTrends: [{ _id: "2026-12-19", count: 2 }],
      recentIncidents: [{ title: "Database unavailable" }]
    }],
    frozenNow
  );

  assert.deepEqual(
    { total: result.total, open: result.open, resolved: result.resolved, critical: result.critical },
    { total: 4, open: 2, resolved: 2, critical: 1 }
  );
  assert.equal(result.mttrMinutes, 90);
  assert.equal(result.weeklyTrends.length, 7);
  assert.deepEqual(result.weeklyTrends.at(-1), { date: "2026-12-19", count: 2 });
  assert.deepEqual(result.weeklyTrends[0], { date: "2026-12-13", count: 0 });
  assert.deepEqual(result.severityDistribution.map(({ count }) => count), [1, 0, 3, 0]);
  assert.deepEqual(result.statusDistribution.map(({ count }) => count), [1, 0, 0, 0, 2]);
  assert.equal(result.recentIncidents[0].title, "Database unavailable");
});

test("dashboard handles an empty incident collection without inventing metric values", () => {
  const result = formatDashboardAnalytics([{}], frozenNow);

  assert.equal(result.total, 0);
  assert.equal(result.open, 0);
  assert.equal(result.resolved, 0);
  assert.equal(result.critical, 0);
  assert.equal(result.mttrMinutes, null);
  assert.ok(result.weeklyTrends.every(({ count }) => count === 0));
  assert.ok(result.severityDistribution.every(({ count }) => count === 0));
  assert.ok(result.statusDistribution.every(({ count }) => count === 0));
  assert.deepEqual(result.recentIncidents, []);
});

test("GET /api/dashboard returns calculated analytics from the dashboard service", async () => {
  const originalAggregate = Incident.aggregate;
  const pipelineCalls = [];
  Incident.aggregate = (pipeline) => {
    pipelineCalls.push(pipeline);
    return {
      exec: async () => [{
        summary: [{ total: 2, open: 1, resolved: 1, critical: 1 }],
        mttr: [{ averageMilliseconds: 60 * 60 * 1000 }],
        severityDistribution: [{ _id: "SEV-1", count: 1 }, { _id: "SEV-2", count: 1 }],
        statusDistribution: [{ _id: "Open", count: 1 }, { _id: "Resolved", count: 1 }],
        weeklyTrends: [],
        recentIncidents: []
      }]
    };
  };

  try {
    const response = await request(createApp()).get("/api/dashboard");
    assert.equal(response.status, 200);
    assert.equal(response.body.total, 2);
    assert.equal(response.body.critical, 1);
    assert.equal(response.body.mttrMinutes, 60);
    assert.equal(pipelineCalls.length, 1);
  } finally {
    Incident.aggregate = originalAggregate;
  }
});
