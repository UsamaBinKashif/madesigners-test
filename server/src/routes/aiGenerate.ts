import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { getGenerativeModel } from "../services/gemini.js";

const router = Router();
router.use(requireAuth);

const copyBody = z.object({
  product: z.string().min(1),
  tone: z.string().min(1),
  platform: z.string().min(1),
  word_limit: z.coerce.number().int().min(10).max(500),
});

const socialBody = z.object({
  platform: z.string().min(1),
  campaign_goal: z.string().min(1),
  brand_voice: z.string().min(1),
});

const hashtagsBody = z.object({
  content: z.string().min(1),
  industry: z.string().min(1),
});

router.post("/copy", async (req, res, next) => {
  try {
    const body = copyBody.parse(req.body);
    const model = getGenerativeModel();
    if (!model) {
      return res.status(503).json({ error: "Gemini API key not configured" });
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const prompt = `You are an advertising copywriter. Write ad copy for:
Product/service: ${body.product}
Tone: ${body.tone}
Platform: ${body.platform}
Maximum length: about ${body.word_limit} words for the body.

Stream your response as plain text. The full streamed text must be valid JSON with exactly this shape (no markdown fences): {"headline":"...","body":"...","cta":"..."}`;

    const stream = await model.generateContentStream(prompt);
    for await (const chunk of stream.stream) {
      const text = chunk.text();
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }
    res.write(`event: done\ndata: {}\n\n`);
    res.end();
  } catch (e) {
    next(e);
  }
});

router.post("/social", async (req, res, next) => {
  try {
    const body = socialBody.parse(req.body);
    const model = getGenerativeModel();
    if (!model) {
      return res.status(503).json({ error: "Gemini API key not configured" });
    }
    const prompt = `Generate exactly 5 distinct social captions for ${body.platform}.
Campaign goal: ${body.campaign_goal}
Brand voice: ${body.brand_voice}

Return JSON only: {"captions":["...","...","...","...","..."]}`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });
    const raw = result.response.text();
    const parsed = JSON.parse(raw) as { captions: string[] };
    if (!Array.isArray(parsed.captions) || parsed.captions.length !== 5) {
      return res.status(502).json({ error: "Invalid model output" });
    }
    return res.json({ captions: parsed.captions });
  } catch (e) {
    next(e);
  }
});

router.post("/hashtags", async (req, res, next) => {
  try {
    const body = hashtagsBody.parse(req.body);
    const model = getGenerativeModel();
    if (!model) {
      return res.status(503).json({ error: "Gemini API key not configured" });
    }
    const prompt = `Suggest exactly 10 relevant hashtags (no # in strings) for this content in the ${body.industry} industry.

Content:
${body.content}

Return JSON only: {"hashtags":["tag1","tag2",...]}`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });
    const raw = result.response.text();
    const parsed = JSON.parse(raw) as { hashtags: string[] };
    if (!Array.isArray(parsed.hashtags) || parsed.hashtags.length !== 10) {
      return res.status(502).json({ error: "Invalid model output" });
    }
    return res.json({ hashtags: parsed.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)) });
  } catch (e) {
    next(e);
  }
});

export default router;
