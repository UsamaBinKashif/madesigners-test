import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const querySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

router.get("/daily-trend", async (req, res, next) => {
  try {
    const q = querySchema.parse(req.query);
    const to = q.to ? new Date(q.to) : new Date();
    const from = q.from ? new Date(q.from) : new Date(to);
    from.setUTCDate(from.getUTCDate() - 29);
    from.setUTCHours(0, 0, 0, 0);
    to.setUTCHours(23, 59, 59, 999);

    const rows = await prisma.campaignDailyStat.groupBy({
      by: ["day"],
      where: {
        day: { gte: from, lte: to },
        campaign: { deletedAt: null },
      },
      _sum: {
        impressions: true,
        clicks: true,
      },
      orderBy: { day: "asc" },
    });

    return res.json({
      data: rows.map((r) => ({
        date: r.day.toISOString().slice(0, 10),
        impressions: Number(r._sum.impressions ?? 0),
        clicks: Number(r._sum.clicks ?? 0),
      })),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
