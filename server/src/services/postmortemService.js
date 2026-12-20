import Incident from "../models/Incident.js";
import Postmortem from "../models/Postmortem.js";
import { POSTMORTEM_SECTIONS } from "../constants/incident.js";
import { buildPostmortemTemplate } from "./incidentService.js";
import HttpError from "../utils/HttpError.js";

async function getResolvedIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new HttpError(404, "Incident not found");
  if (incident.status !== "Resolved") {
    throw new HttpError(409, "Postmortems can only be created for resolved incidents");
  }
  return incident;
}

export async function createPostmortem(id) {
  const incident = await getResolvedIncident(id);
  const existing = await Postmortem.findOne({ incident: incident._id });
  if (existing) return existing;

  return Postmortem.create({
    incident: incident._id,
    ...buildPostmortemTemplate(incident)
  });
}

export async function getPostmortem(id) {
  const postmortem = await Postmortem.findOne({ incident: id });
  if (!postmortem) throw new HttpError(404, "Postmortem not found");
  return postmortem;
}

export async function updatePostmortem(id, changes) {
  await getResolvedIncident(id);
  const allowedChanges = Object.fromEntries(
    Object.entries(changes).filter(([field]) => POSTMORTEM_SECTIONS.includes(field))
  );
  const postmortem = await Postmortem.findOneAndUpdate(
    { incident: id },
    { $set: allowedChanges },
    { new: true, runValidators: true }
  );
  if (!postmortem) throw new HttpError(404, "Postmortem not found; create it first");
  return postmortem;
}
