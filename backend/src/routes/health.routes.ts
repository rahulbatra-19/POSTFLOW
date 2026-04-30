import { Router } from "express";
import { env } from "../config/env.js";

const router: Router = Router();

router.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    env: env.NODE_ENV,
    textModel: env.GROQ_TEXT_MODEL,
    visionModel: env.GROQ_VISION_MODEL,
  });
});

export default router;
