import mongoose from "mongoose";
import { POSTMORTEM_SECTIONS } from "../constants/incident.js";

const postmortemSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Incident",
      required: true,
      unique: true,
      index: true
    },
    incidentSummary: { type: String, default: "" },
    impactAssessment: { type: String, default: "" },
    timeline: { type: String, default: "" },
    rootCauseAnalysis: { type: String, default: "" },
    contributingFactors: { type: String, default: "" },
    resolutionAndRecovery: { type: String, default: "" },
    whatWentWell: { type: String, default: "" },
    whatWentWrong: { type: String, default: "" },
    correctiveAndPreventiveActions: { type: String, default: "" },
    lessonsLearned: { type: String, default: "" }
  },
  { timestamps: true }
);

postmortemSchema.statics.sectionNames = POSTMORTEM_SECTIONS;

export default mongoose.models.Postmortem || mongoose.model("Postmortem", postmortemSchema);
