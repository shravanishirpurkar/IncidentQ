import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import { get } from "../controllers/dashboardController.js";

const router = Router();

router.get("/", asyncHandler(get));

export default router;
