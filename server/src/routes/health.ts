import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { env } from "../config/env.js";
import { geminiConfigured } from "../services/gemini.js";

const router = Router();

router.get("/", async (_req, res) => {
  let database: "up" | "down" = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "up";
  } catch {
    database = "down";
  }

  return res.json({
    status: database === "up" ? "ok" : "degraded",
    database,
    gemini: geminiConfigured() ? "configured" : "missing_api_key",
    model: env.GEMINI_MODEL,
    timestamp: new Date().toISOString(),
  });
});

export default router;
