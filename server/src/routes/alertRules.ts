import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { createAlertRuleSchema, updateAlertRuleSchema } from "../validators/alertRule.js";

const router = Router();
router.use(requireAuth);

const listQuery = z.object({
  campaignId: z.string().uuid().optional(),
});

router.get("/", async (req, res, next) => {
  try {
    const q = listQuery.parse(req.query);
    const rules = await prisma.alertRule.findMany({
      where: {
        ...(q.campaignId ? { campaignId: q.campaignId } : {}),
        campaign: { deletedAt: null },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({
      data: rules.map((r) => ({
        id: r.id,
        campaignId: r.campaignId,
        metric: r.metric,
        operator: r.operator,
        threshold: Number(r.threshold),
        enabled: r.enabled,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = createAlertRuleSchema.parse(req.body);
    const campaign = await prisma.campaign.findFirst({
      where: { id: body.campaignId, deletedAt: null },
    });
    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }
    const rule = await prisma.alertRule.create({
      data: {
        campaignId: body.campaignId,
        metric: body.metric,
        operator: body.operator,
        threshold: body.threshold,
        enabled: body.enabled,
      },
    });
    return res.status(201).json({
      id: rule.id,
      campaignId: rule.campaignId,
      metric: rule.metric,
      operator: rule.operator,
      threshold: Number(rule.threshold),
      enabled: rule.enabled,
      createdAt: rule.createdAt.toISOString(),
    });
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const body = updateAlertRuleSchema.parse(req.body);
    const existing = await prisma.alertRule.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: "Rule not found" });
    }
    const rule = await prisma.alertRule.update({
      where: { id: req.params.id },
      data: {
        ...(body.metric !== undefined ? { metric: body.metric } : {}),
        ...(body.operator !== undefined ? { operator: body.operator } : {}),
        ...(body.threshold !== undefined ? { threshold: body.threshold } : {}),
        ...(body.enabled !== undefined ? { enabled: body.enabled } : {}),
      },
    });
    return res.json({
      id: rule.id,
      campaignId: rule.campaignId,
      metric: rule.metric,
      operator: rule.operator,
      threshold: Number(rule.threshold),
      enabled: rule.enabled,
      createdAt: rule.createdAt.toISOString(),
    });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await prisma.alertRule.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch {
    return res.status(404).json({ error: "Rule not found" });
  }
});

export default router;
