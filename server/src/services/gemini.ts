import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env.js";

export function getGenerativeModel() {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;
  const ai = new GoogleGenerativeAI(key);
  return ai.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: {
      maxOutputTokens: 8192,
    },
  });
}

export function geminiConfigured() {
  return Boolean(env.GEMINI_API_KEY);
}
