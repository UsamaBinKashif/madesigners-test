import type { Campaign, CampaignDailyStat, Client } from "@prisma/client";

export type CampaignWithClient = Campaign & { clientRef?: Client };

export function serializeCampaign(c: CampaignWithClient) {
  return {
    id: c.id,
    name: c.name,
    clientId: c.clientId,
    client: c.clientRef?.name ?? "",
    status: c.status,
    budget: Number(c.budget),
    spend: Number(c.spend),
    impressions: Number(c.impressions),
    clicks: Number(c.clicks),
    conversions: Number(c.conversions),
    deletedAt: c.deletedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    ctr: c.impressions > 0n ? (Number(c.clicks) / Number(c.impressions)) * 100 : 0,
    roas:
      Number(c.spend) > 0
        ? (Number(c.conversions) * 95) / Number(c.spend)
        : 0,
  };
}

export function serializeDailyStat(d: CampaignDailyStat) {
  return {
    date: d.day.toISOString().slice(0, 10),
    impressions: Number(d.impressions),
    clicks: Number(d.clicks),
  };
}
