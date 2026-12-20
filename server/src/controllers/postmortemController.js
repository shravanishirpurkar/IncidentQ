import * as postmortemService from "../services/postmortemService.js";

export async function create(req, res) {
  res.status(201).json(await postmortemService.createPostmortem(req.params.id));
}

export async function get(req, res) {
  res.json(await postmortemService.getPostmortem(req.params.id));
}

export async function update(req, res) {
  res.json(await postmortemService.updatePostmortem(req.params.id, req.body));
}
