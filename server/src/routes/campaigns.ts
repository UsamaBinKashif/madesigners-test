import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createCampaignSchema,
  listCampaignsQuerySchema,
  updateCampaignSchema,
} from "../validators/campaign.js";
import { serializeCampaign, serializeDailyStat } from "../utils/campaignJson.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const q = listCampaignsQuerySchema.parse(req.query);
    const where: Prisma.CampaignWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status } : {}),
      ...(q.clientId ? { clientId: q.clientId } : {}),
      ...(q.client
        ? { clientRef: { name: { contains: q.client, mode: "insensitive" } } }
        : {}),
      ...(q.q
        ? {
            OR: [
              { name: { contains: q.q, mode: "insensitive" } },
              { clientRef: { name: { contains: q.q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.CampaignOrderByWithRelationInput =
      q.sort === "client"
        ? { clientRef: { name: q.order } }
        : { [q.sort]: q.order };

    const [total, rows] = await prisma.$transaction([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        orderBy,
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: { clientRef: true },
      }),
    ]);

    return res.json({
      data: rows.map(serializeCampaign),
      meta: { page: q.page, pageSize: q.pageSize, total },
    });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = createCampaignSchema.parse(req.body);
    const client = await prisma.client.findFirst({
      where: { id: body.clientId, deletedAt: null },
    });
    if (!client) {
      return res.status(400).json({ error: "Invalid or archived clientId" });
    }
    const c = await prisma.campaign.create({
      data: {
        name: body.name,
        clientId: body.clientId,
        status: body.status,
        budget: body.budget,
        spend: body.spend,
        impressions: BigInt(body.impressions),
        clicks: BigInt(body.clicks),
        conversions: BigInt(body.conversions),
      },
      include: { clientRef: true },
    });
    return res.status(201).json(serializeCampaign(c));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const c = await prisma.campaign.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        dailyStats: { orderBy: { day: "asc" }, take: 90 },
        clientRef: true,
      },
    });
    if (!c) {
      return res.status(404).json({ error: "Campaign not found" });
    }
    const { dailyStats, ...rest } = c;
    return res.json({
      ...serializeCampaign(rest),
      dailyTrend: dailyStats.map(serializeDailyStat),
    });
  } catch (e) {
    next(e);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const body = updateCampaignSchema.parse(req.body);
    const existing = await prisma.campaign.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!existing) {
      return res.status(404).json({ error: "Campaign not found" });
    }
    if (body.clientId) {
      const client = await prisma.client.findFirst({
        where: { id: body.clientId, deletedAt: null },
      });
      if (!client) {
        return res.status(400).json({ error: "Invalid or archived clientId" });
      }
    }
    const data: Prisma.CampaignUpdateInput = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.clientId !== undefined) {
      data.clientRef = { connect: { id: body.clientId } };
    }
    if (body.status !== undefined) data.status = body.status;
    if (body.budget !== undefined) data.budget = body.budget;
    if (body.spend !== undefined) data.spend = body.spend;
    if (body.impressions !== undefined) data.impressions = BigInt(body.impressions);
    if (body.clicks !== undefined) data.clicks = BigInt(body.clicks);
    if (body.conversions !== undefined) data.conversions = BigInt(body.conversions);

    const c = await prisma.campaign.update({
      where: { id: req.params.id },
      data,
      include: { clientRef: true },
    });
    return res.json(serializeCampaign(c));
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const existing = await prisma.campaign.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!existing) {
      return res.status(404).json({ error: "Campaign not found" });
    }
    const c = await prisma.campaign.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
      include: { clientRef: true },
    });
    return res.json(serializeCampaign(c));
  } catch (e) {
    next(e);
  }
});

export default router;
