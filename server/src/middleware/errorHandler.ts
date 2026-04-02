import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = req.requestId;
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.flatten(),
      requestId,
    });
  }
  if (err instanceof Error && err.message === "NOT_FOUND") {
    return res.status(404).json({ error: "Not found", requestId });
  }
  console.error(`[${requestId}]`, err);
  return res.status(500).json({ error: "Internal server error", requestId });
}
