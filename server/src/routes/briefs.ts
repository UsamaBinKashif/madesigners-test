import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { getGenerativeModel } from "../services/gemini.js";

const router = Router();
router.use(requireAuth);

const briefSchema = z.object({
  clientName: z.string().min(1),
  industry: z.string().min(1),
  website: z.string().min(1),
  competitors: z.string().min(1),
  objective: z.enum(["awareness", "consideration", "conversion"]),
  audience: z.string().min(1),
  budget: z.string().min(1),
  tone: z.string().min(1),
  imageryStyle: z.string().min(1),
  colorDirection: z.string().min(1),
  dosAndDonts: z.string().min(1),
});

const outputSchemaDescription = `{
  "campaignTitle": string,
  "headlines": [string, string, string],
  "toneOfVoiceGuide": string,
  "channels": [ { "name": string, "budgetPercent": number } ],
  "heroVisualDirection": string
}`;

function titleFromDoc(doc: Record<string, unknown>, fallback: string) {
  const t = doc.campaignTitle;
  return typeof t === "string" && t.trim() ? t.trim() : fallback;
}

router.get("/", async (req, res, next) => {
  try {
    const limit = z.coerce.number().int().min(1).max(100).parse(req.query.limit ?? 50);
    const rows = await prisma.creativeBrief.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        formInput: true,
      },
    });
    return res.json({
      data: rows.map((r) => ({
        id: r.id,
        title: r.title,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        summary: {
          clientName: (r.formInput as { clientName?: string }).clientName ?? "",
          objective: (r.formInput as { objective?: string }).objective ?? "",
        },
      })),
    });
  } catch (e) {
    next(e);
  }
});

router.post("/generate", async (req, res, next) => {
  try {
    const body = briefSchema.parse(req.body);
    const model = getGenerativeModel();
    if (!model) {
      return res.status(503).json({ error: "Gemini API key not configured" });
    }

    const prompt = `You are a creative director at a top advertising agency. Based on this brief, produce structured creative direction.

Client: ${body.clientName}
Industry: ${body.industry}
Website: ${body.website}
Key competitors: ${body.competitors}

Campaign objective: ${body.objective}
Target audience: ${body.audience}
Budget notes: ${body.budget}

Creative preferences:
- Tone: ${body.tone}
- Imagery style: ${body.imageryStyle}
- Color direction: ${body.colorDirection}
- Do's and don'ts: ${body.dosAndDonts}

Return ONLY valid JSON matching this shape (no markdown fences):
${outputSchemaDescription}

Rules:
- channels: 3–5 entries, budgetPercent integers summing to 100
- headlines: exactly 3 distinct options
- toneOfVoiceGuide: 2–4 short paragraphs as one string with newline breaks
- heroVisualDirection: vivid description of a hero image concept`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const raw = result.response.text();
    const doc = JSON.parse(raw) as Record<string, unknown>;

    const saved = await prisma.creativeBrief.create({
      data: {
        userId: req.user!.sub,
        title: titleFromDoc(doc, body.clientName),
        formInput: body as object,
        aiOutput: doc as object,
      },
    });

    return res.json({ id: saved.id, creativeDirection: doc });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const row = await prisma.creativeBrief.findFirst({
      where: { id: req.params.id, userId: req.user!.sub },
    });
    if (!row) return res.status(404).json({ error: "Brief not found" });
    return res.json({
      id: row.id,
      title: row.title,
      formInput: row.formInput,
      creativeDirection: row.aiOutput,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const r = await prisma.creativeBrief.deleteMany({
      where: { id: req.params.id, userId: req.user!.sub },
    });
    if (r.count === 0) return res.status(404).json({ error: "Brief not found" });
    return res.status(204).send();
  } catch (e) {
    next(e);
  }
});

export default router;
