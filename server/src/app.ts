import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import authRouter from "./routes/auth.js";
import campaignsRouter from "./routes/campaigns.js";
import analyticsRouter from "./routes/analytics.js";
import healthRouter from "./routes/health.js";
import aiGenerateRouter from "./routes/aiGenerate.js";
import briefsRouter from "./routes/briefs.js";
import alertRulesRouter from "./routes/alertRules.js";
import notificationsRouter from "./routes/notifications.js";
import clientsRouter from "./routes/clients.js";
import settingsRouter from "./routes/settings.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { env } from "./config/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(requestIdMiddleware);
app.use(
  morgan(":method :url :status :response-time ms", {
    stream: {
      write: (line) => {
        process.stdout.write(line);
      },
    },
  }),
);

const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/health", healthRouter);

app.get("/openapi.yaml", (_req, res) => {
  res.type("text/yaml").sendFile(path.join(__dirname, "..", "openapi.yaml"));
});

app.use("/api", apiLimiter);
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/campaigns", campaignsRouter);
app.use("/api/clients", clientsRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/generate", aiGenerateRouter);
app.use("/api/briefs", briefsRouter);
app.use("/api/alert-rules", alertRulesRouter);
app.use("/api/notifications", notificationsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);
