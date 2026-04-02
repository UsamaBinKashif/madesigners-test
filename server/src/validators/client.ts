import { z } from "zod";

export const createClientSchema = z.object({
  name: z.string().min(1).max(500),
  industry: z.string().max(500).optional().nullable(),
  website: z.string().max(2000).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

export const updateClientSchema = createClientSchema.partial();

export const listClientsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(50),
  q: z.string().optional(),
});
