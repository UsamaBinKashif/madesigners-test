export type CampaignRow = {
  id: string;
  name: string;
  clientId?: string;
  client: string;
  status: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr?: number;
  roas?: number;
};

export type ClientRow = {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BriefSummary = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  summary: { clientName: string; objective: string };
};

export type CreativeDirectionDoc = {
  campaignTitle?: string;
  headlines?: string[];
  toneOfVoiceGuide?: string;
  channels?: { name: string; budgetPercent: number }[];
  heroVisualDirection?: string;
};

export type TrendPoint = { date: string; impressions: number; clicks: number };

export type MockBundle = {
  campaigns: CampaignRow[];
  dailyTrend: TrendPoint[];
};
