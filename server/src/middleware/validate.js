import { validationResult } from "express-validator";
import HttpError from "../utils/HttpError.js";

export default function validate(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new HttpError(400, errors.array().map(({ msg }) => msg).join(", ")));
  }
  next();
}
