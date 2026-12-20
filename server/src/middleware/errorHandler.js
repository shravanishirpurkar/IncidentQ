import mongoose from "mongoose";
import HttpError from "../utils/HttpError.js";

export default function errorHandler(error, _req, res, _next) {
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: "Invalid resource identifier" });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ error: "A postmortem already exists for this incident" });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
}
