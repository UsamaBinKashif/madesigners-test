import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const patchSchema = z.object({
  settings: z.record(z.unknown()).optional(),
});

router.get("/me", async (req, res, next) => {
  try {
    const u = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { email: true, settings: true, createdAt: true },
    });
    if (!u) return res.status(404).json({ error: "User not found" });
    return res.json({
      email: u.email,
      settings: (u.settings as Record<string, unknown> | null) ?? {},
      createdAt: u.createdAt.toISOString(),
    });
  } catch (e) {
    next(e);
  }
});

router.patch("/me", async (req, res, next) => {
  try {
    const body = patchSchema.parse(req.body);
    const u = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!u) return res.status(404).json({ error: "User not found" });
    const prev = (u.settings as Record<string, unknown> | null) ?? {};
    const nextSettings = body.settings ? { ...prev, ...body.settings } : prev;
    const updated = await prisma.user.update({
      where: { id: req.user!.sub },
      data: { settings: nextSettings as object },
      select: { email: true, settings: true },
    });
    return res.json({
      email: updated.email,
      settings: (updated.settings as Record<string, unknown>) ?? {},
    });
  } catch (e) {
    next(e);
  }
});

export default router;
