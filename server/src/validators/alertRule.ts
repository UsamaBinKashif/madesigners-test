import { z } from "zod";

export const createAlertRuleSchema = z.object({
  campaignId: z.string().uuid(),
  metric: z.enum(["ctr", "spend_ratio"]),
  operator: z.enum(["lt", "gt"]),
  threshold: z.coerce.number().positive(),
  enabled: z.boolean().optional().default(true),
});

export const updateAlertRuleSchema = createAlertRuleSchema.partial().omit({ campaignId: true });
