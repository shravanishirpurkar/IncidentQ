import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Incident from "../src/models/Incident.js";
import Postmortem from "../src/models/Postmortem.js";
import { createApp } from "../src/app.js";
import {
  applyStatusTransition,
  buildPostmortemTemplate
} from "../src/services/incidentService.js";

const app = createApp();

test("POST /api/incidents rejects missing and invalid required fields", async () => {
  const response = await request(app).post("/api/incidents").send({
    title: " ",
    severity: "SEV-5"
  });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /Title is required/);
  assert.match(response.body.error, /Severity is invalid/);
});

test("incident detail routes reject malformed MongoDB ids", async () => {
  const response = await request(app).get("/api/incidents/not-an-id");

  assert.equal(response.status, 400);
  assert.equal(response.body.error, "Incident id must be a valid MongoDB id");
});

test("incident schema requires valid incident details and enum values", async () => {
  const incident = new Incident({
    title: "Database unavailable",
    description: "Writes are failing",
    severity: "SEV-1",
    affectedService: "Storage",
    assignedEngineer: "On-call"
  });
  await assert.doesNotReject(incident.validate());

  incident.severity = "SEV-5";
  await assert.rejects(incident.validate(), /`SEV-5` is not a valid enum value/);
});

test("status transitions timestamp resolution and clear it when reopened", () => {
  const resolvedAt = new Date("2026-01-01T10:00:00.000Z");
  const incident = {
    status: "Investigating",
    resolvedAt: null,
    timeline: [],
    save() {}
  };

  assert.equal(applyStatusTransition(incident, "Resolved", resolvedAt), true);
  assert.equal(incident.resolvedAt, resolvedAt);
  assert.equal(incident.timeline.length, 1);
  assert.equal(incident.timeline[0].status, "Resolved");

  assert.equal(applyStatusTransition(incident, "Open", new Date()), true);
  assert.equal(incident.resolvedAt, null);
  assert.equal(incident.timeline.length, 2);
});

test("repeating the current status does not duplicate timeline or resolution time", () => {
  const firstResolution = new Date("2026-01-01T10:00:00.000Z");
  const incident = {
    status: "Resolved",
    resolvedAt: firstResolution,
    timeline: []
  };

  assert.equal(applyStatusTransition(incident, "Resolved", new Date()), false);
  assert.equal(incident.resolvedAt, firstResolution);
  assert.equal(incident.timeline.length, 0);
});

test("postmortem schema has all requested editable sections", () => {
  const postmortem = new Postmortem({ incident: new Incident()._id });
  const sectionNames = [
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
  ];

  for (const section of sectionNames) {
    assert.equal(typeof postmortem[section], "string");
    assert.ok(Object.hasOwn(postmortem.toObject(), section));
  }
});

test("postmortem template prepopulates incident context and timeline", () => {
  const template = buildPostmortemTemplate({
    title: "Database unavailable",
    description: "Writes failed",
    severity: "SEV-1",
    affectedService: "Storage",
    resolvedAt: new Date("2026-01-01T10:00:00.000Z"),
    timeline: [{ timestamp: new Date("2026-01-01T09:00:00.000Z"), message: "Detected" }]
  });

  assert.match(template.incidentSummary, /Database unavailable/);
  assert.match(template.impactAssessment, /Storage/);
  assert.match(template.timeline, /Detected/);
  assert.match(template.resolutionAndRecovery, /2026-01-01T10:00:00.000Z/);
});
