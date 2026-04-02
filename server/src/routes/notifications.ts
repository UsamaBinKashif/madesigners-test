import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

router.get("/", async (req, res, next) => {
  try {
    const q = listQuery.parse(req.query);
    const [rows, unreadCount] = await prisma.$transaction([
      prisma.alert.findMany({
        orderBy: { createdAt: "desc" },
        take: q.limit,
      }),
      prisma.alert.count({ where: { readAt: null } }),
    ]);
    return res.json({
      data: rows.map((a) => ({
        id: a.id,
        campaignId: a.campaignId,
        ruleId: a.ruleId,
        title: a.title,
        body: a.body,
        severity: a.severity,
        readAt: a.readAt?.toISOString() ?? null,
        createdAt: a.createdAt.toISOString(),
      })),
      unreadCount,
    });
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/read", async (req, res, next) => {
  try {
    const updated = await prisma.alert.update({
      where: { id: req.params.id },
      data: { readAt: new Date() },
    });
    return res.json({
      id: updated.id,
      readAt: updated.readAt?.toISOString() ?? null,
    });
  } catch {
    return res.status(404).json({ error: "Notification not found" });
  }
});

router.post("/read-all", async (_req, res, next) => {
  try {
    await prisma.alert.updateMany({
      where: { readAt: null },
      data: { readAt: new Date() },
    });
    return res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
