import { body, param, query } from "express-validator";
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from "../constants/incident.js";

export const incidentIdValidator = [
  param("id").isMongoId().withMessage("Incident id must be a valid MongoDB id")
];

export const createIncidentValidator = [
  body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 200 }),
  body("description").trim().notEmpty().withMessage("Description is required").isLength({ max: 10000 }),
  body("severity").isIn(INCIDENT_SEVERITIES).withMessage("Severity is invalid"),
  body("status").optional().isIn(INCIDENT_STATUSES).withMessage("Status is invalid"),
  body("affectedService").trim().notEmpty().withMessage("Affected service is required").isLength({ max: 200 }),
  body("assignedEngineer").trim().notEmpty().withMessage("Assigned engineer is required").isLength({ max: 200 })
];

export const updateIncidentValidator = [
  ...incidentIdValidator,
  body().isObject().withMessage("Request body must be an object"),
  body("title").optional().trim().notEmpty().isLength({ max: 200 }),
  body("description").optional().trim().notEmpty().isLength({ max: 10000 }),
  body("severity").optional().isIn(INCIDENT_SEVERITIES),
  body("affectedService").optional().trim().notEmpty().isLength({ max: 200 }),
  body("assignedEngineer").optional().trim().notEmpty().isLength({ max: 200 }),
  body("status").not().exists().withMessage("Use the status endpoint to change status")
];

export const statusValidator = [
  ...incidentIdValidator,
  body("status").isIn(INCIDENT_STATUSES).withMessage("Status is invalid")
];

export const timelineValidator = [
  ...incidentIdValidator,
  body("message").trim().notEmpty().withMessage("Timeline message is required").isLength({ max: 2000 })
];

export const listIncidentsValidator = [
  query("severity").optional().isIn(INCIDENT_SEVERITIES),
  query("status").optional().isIn(INCIDENT_STATUSES),
  query("sort").optional().isIn(["newest", "oldest", "severity"]),
  query("search").optional().trim().isLength({ max: 200 })
];

export const postmortemValidator = [
  ...incidentIdValidator,
  body().isObject().withMessage("Request body must be an object"),
  body("incident").not().exists().withMessage("Incident association cannot be changed"),
  body("createdAt").not().exists().withMessage("Created timestamp cannot be changed"),
  body("updatedAt").not().exists().withMessage("Updated timestamp cannot be changed"),
  ...[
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
  ].map((field) => body(field).optional().isString().withMessage(`${field} must be a string`).isLength({ max: 20000 }))
];
