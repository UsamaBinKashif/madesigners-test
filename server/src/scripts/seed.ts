import "dotenv/config";
import { readFileSync } from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";

type SeedCampaign = {
  name: string;
  client: string;
  status: "active" | "paused" | "completed" | "draft";
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
};

function loadSeedFile() {
  const file = path.join(process.cwd(), "data", "seed-campaigns.json");
  const raw = readFileSync(file, "utf-8");
  return JSON.parse(raw) as { campaigns: SeedCampaign[] };
}

function daysBack(n: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

async function main() {
  const force = process.env.FORCE_SEED === "true";
  const existingCampaigns = await prisma.campaign.count();
  if (existingCampaigns > 0 && !force) {
    console.info(
      "Seed skipped: campaigns already exist. Set FORCE_SEED=true to wipe and re-seed demo data.",
    );
    return;
  }

  const email = "demo@maddesigner.dev";
  const password = "Demo123!";
  const hash = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.creativeBrief.deleteMany(),
    prisma.alert.deleteMany(),
    prisma.alertRule.deleteMany(),
    prisma.campaignDailyStat.deleteMany(),
    prisma.campaign.deleteMany(),
    prisma.client.deleteMany(),
  ]);

  await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash: hash },
    update: { passwordHash: hash },
  });

  const { campaigns } = loadSeedFile();
  const uniqueClients = [...new Set(campaigns.map((c) => c.client))];
  const clientIdByName = new Map<string, string>();

  for (const name of uniqueClients) {
    const cl = await prisma.client.create({
      data: {
        name,
        industry: "Advertising",
        website: "https://example.com",
      },
    });
    clientIdByName.set(name, cl.id);
  }

  for (const c of campaigns) {
    const clientId = clientIdByName.get(c.client);
    if (!clientId) throw new Error(`Missing client for ${c.client}`);
    const created = await prisma.campaign.create({
      data: {
        name: c.name,
        clientId,
        status: c.status,
        budget: c.budget,
        spend: c.spend,
        impressions: BigInt(c.impressions),
        clicks: BigInt(c.clicks),
        conversions: BigInt(c.conversions),
      },
    });

    for (let i = 0; i < 30; i++) {
      const day = daysBack(29 - i);
      const wave = 0.75 + Math.sin(i / 4) * 0.15;
      const imp = Math.floor((Number(created.impressions) / 30) * wave);
      const clk = Math.floor((Number(created.clicks) / 30) * wave);
      await prisma.campaignDailyStat.create({
        data: {
          campaignId: created.id,
          day,
          impressions: BigInt(Math.max(100, imp)),
          clicks: BigInt(Math.max(5, clk)),
        },
      });
    }

    await prisma.alertRule.createMany({
      data: [
        {
          campaignId: created.id,
          metric: "ctr",
          operator: "lt",
          threshold: 1,
          enabled: true,
        },
        {
          campaignId: created.id,
          metric: "spend_ratio",
          operator: "gt",
          threshold: 90,
          enabled: true,
        },
      ],
    });
  }

  console.info("Seed complete. Login:", email, "/", password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
