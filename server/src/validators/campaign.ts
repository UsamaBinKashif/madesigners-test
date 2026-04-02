import { z } from "zod";

export const campaignStatus = z.enum(["active", "paused", "completed", "draft"]);

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(500),
  clientId: z.string().uuid(),
  status: campaignStatus,
  budget: z.coerce.number().nonnegative(),
  spend: z.coerce.number().nonnegative().optional().default(0),
  impressions: z.coerce.number().int().nonnegative().optional().default(0),
  clicks: z.coerce.number().int().nonnegative().optional().default(0),
  conversions: z.coerce.number().int().nonnegative().optional().default(0),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const listCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: campaignStatus.optional(),
  client: z.string().optional(),
  clientId: z.string().uuid().optional(),
  q: z.string().optional(),
  sort: z
    .enum(["name", "client", "status", "budget", "spend", "createdAt"])
    .optional()
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
});
