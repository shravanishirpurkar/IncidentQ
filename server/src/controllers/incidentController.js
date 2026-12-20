import * as incidentService from "../services/incidentService.js";

export async function list(req, res) {
  res.json(await incidentService.listIncidents(req.query));
}

export async function create(req, res) {
  res.status(201).json(await incidentService.createIncident(req.body));
}

export async function get(req, res) {
  res.json(await incidentService.getIncident(req.params.id));
}

export async function update(req, res) {
  res.json(await incidentService.updateIncident(req.params.id, req.body));
}

export async function remove(req, res) {
  await incidentService.deleteIncident(req.params.id);
  res.status(204).end();
}

export async function changeStatus(req, res) {
  res.json(await incidentService.changeIncidentStatus(req.params.id, req.body.status));
}

export async function addTimelineEntry(req, res) {
  res.status(201).json(await incidentService.addTimelineEntry(req.params.id, req.body.message));
}
