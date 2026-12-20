import { Router } from "express";
import * as incidentController from "../controllers/incidentController.js";
import * as postmortemController from "../controllers/postmortemController.js";
import validate from "../middleware/validate.js";
import asyncHandler from "../middleware/asyncHandler.js";
import {
  createIncidentValidator,
  incidentIdValidator,
  listIncidentsValidator,
  postmortemValidator,
  statusValidator,
  timelineValidator,
  updateIncidentValidator
} from "../validators/incidentValidators.js";

const router = Router();

router
  .route("/")
  .get(listIncidentsValidator, validate, asyncHandler(incidentController.list))
  .post(createIncidentValidator, validate, asyncHandler(incidentController.create));

router
  .route("/:id")
  .get(incidentIdValidator, validate, asyncHandler(incidentController.get))
  .patch(updateIncidentValidator, validate, asyncHandler(incidentController.update))
  .delete(incidentIdValidator, validate, asyncHandler(incidentController.remove));

router.patch("/:id/status", statusValidator, validate, asyncHandler(incidentController.changeStatus));
router.post("/:id/timeline", timelineValidator, validate, asyncHandler(incidentController.addTimelineEntry));

router.post("/:id/postmortem", incidentIdValidator, validate, asyncHandler(postmortemController.create));
router.get("/:id/postmortem", incidentIdValidator, validate, asyncHandler(postmortemController.get));
router.patch("/:id/postmortem", postmortemValidator, validate, asyncHandler(postmortemController.update));

export default router;
