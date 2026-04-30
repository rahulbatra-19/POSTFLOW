import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { corsOrigins, env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import postRoutes from "./routes/post.routes.js";
import rewriteRoutes from "./routes/rewrite.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/errorHandler.js";

export function createServer(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins,
      credentials: false,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  if (env.NODE_ENV !== "test") {
    app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  }

  app.use("/api", healthRoutes);
  app.use("/api", rewriteRoutes);
  app.use("/api", postRoutes);

  app.get("/", (_req, res) => {
    res.json({
      name: "aipost-backend",
      status: "ok",
      docs:
        "/api/health, /api/metadata, /api/integrations/status, POST /api/rewrite, POST /api/post/linkedin",
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
