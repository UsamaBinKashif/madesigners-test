import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { createClientSchema, listClientsQuerySchema, updateClientSchema } from "../validators/client.js";

const router = Router();
router.use(requireAuth);

function serializeClient(c: {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  notes: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: c.id,
    name: c.name,
    industry: c.industry,
    website: c.website,
    notes: c.notes,
    deletedAt: c.deletedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

router.get("/", async (req, res, next) => {
  try {
    const q = listClientsQuerySchema.parse(req.query);
    const where: Prisma.ClientWhereInput = {
      deletedAt: null,
      ...(q.q
        ? {
            OR: [
              { name: { contains: q.q, mode: "insensitive" } },
              { industry: { contains: q.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [total, rows] = await prisma.$transaction([
      prisma.client.count({ where }),
      prisma.client.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);
    return res.json({
      data: rows.map(serializeClient),
      meta: { page: q.page, pageSize: q.pageSize, total },
    });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = createClientSchema.parse(req.body);
    const dup = await prisma.client.findFirst({
      where: {
        name: { equals: body.name, mode: "insensitive" },
        deletedAt: null,
      },
    });
    if (dup) {
      return res.status(409).json({ error: "A client with this name already exists" });
    }
    const c = await prisma.client.create({
      data: {
        name: body.name,
        industry: body.industry ?? undefined,
        website: body.website ?? undefined,
        notes: body.notes ?? undefined,
      },
    });
    return res.status(201).json(serializeClient(c));
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const c = await prisma.client.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!c) return res.status(404).json({ error: "Client not found" });
    return res.json(serializeClient(c));
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const body = updateClientSchema.parse(req.body);
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!existing) return res.status(404).json({ error: "Client not found" });
    if (body.name && body.name !== existing.name) {
      const dup = await prisma.client.findFirst({
        where: {
          name: { equals: body.name, mode: "insensitive" },
          deletedAt: null,
          NOT: { id: existing.id },
        },
      });
      if (dup) {
        return res.status(409).json({ error: "A client with this name already exists" });
      }
    }
    const c = await prisma.client.update({
      where: { id: req.params.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.industry !== undefined ? { industry: body.industry } : {}),
        ...(body.website !== undefined ? { website: body.website } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
      },
    });
    return res.json(serializeClient(c));
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!existing) return res.status(404).json({ error: "Client not found" });
    const activeCampaigns = await prisma.campaign.count({
      where: { clientId: req.params.id, deletedAt: null },
    });
    if (activeCampaigns > 0) {
      return res.status(409).json({
        error: "Cannot delete client with active campaigns. Archive or reassign campaigns first.",
      });
    }
    const c = await prisma.client.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    return res.json(serializeClient(c));
  } catch (e) {
    next(e);
  }
});

export default router;
