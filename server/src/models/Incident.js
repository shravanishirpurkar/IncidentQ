import mongoose from "mongoose";
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from "../constants/incident.js";

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["created", "status", "update"],
      required: true
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: INCIDENT_STATUSES },
    timestamp: { type: Date, required: true, default: Date.now }
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    severity: { type: String, required: true, enum: INCIDENT_SEVERITIES },
    status: {
      type: String,
      required: true,
      enum: INCIDENT_STATUSES,
      default: "Open"
    },
    affectedService: { type: String, required: true, trim: true, maxlength: 200 },
    assignedEngineer: { type: String, required: true, trim: true, maxlength: 200 },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineEntrySchema], default: [] }
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ title: "text", description: "text", affectedService: "text" });

export default mongoose.models.Incident || mongoose.model("Incident", incidentSchema);
