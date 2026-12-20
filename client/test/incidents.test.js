import test from "node:test";
import assert from "node:assert/strict";
import {
  buildIncidentParams,
  getSeverityTone,
  getStatusTone,
  relativeTime
} from "../src/utils/incidents.js";

test("incident list parameters omit blank filters and trim the search term", () => {
  assert.deepEqual(
    buildIncidentParams({
      search: "  payment timeout  ",
      severity: "",
      status: "Open",
      sort: "newest"
    }),
    { search: "payment timeout", status: "Open", sort: "newest" }
  );
});

test("incident badges map supported severity and status values to stable styles", () => {
  assert.equal(getSeverityTone("SEV-1"), "critical");
  assert.equal(getSeverityTone("SEV-4"), "low");
  assert.equal(getStatusTone("Investigating"), "investigating");
  assert.equal(getStatusTone("Resolved"), "resolved");
});

test("relative incident time covers recent, hour, day, and invalid timestamps", () => {
  const now = new Date("2026-12-19T12:00:00.000Z").getTime();

  assert.equal(relativeTime("2026-12-19T11:59:30.000Z", now), "Just now");
  assert.equal(relativeTime("2026-12-19T11:35:00.000Z", now), "25m ago");
  assert.equal(relativeTime("2026-12-19T08:00:00.000Z", now), "4h ago");
  assert.equal(relativeTime("2026-12-17T12:00:00.000Z", now), "2d ago");
  assert.equal(relativeTime("not a timestamp", now), "Unknown time");
});
