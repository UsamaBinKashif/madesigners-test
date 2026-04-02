import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { prisma } from "../lib/prisma.js";
import { env } from "../config/env.js";
import { getIo } from "../socket/index.js";

let redis: Redis | null = null;
let worker: Worker | null = null;
let alertQueue: Queue | null = null;

function evalCtr(clicks: bigint, impressions: bigint) {
  if (impressions <= 0n) return 0;
  return (Number(clicks) / Number(impressions)) * 100;
}

function evalSpendRatio(spend: { toString(): string }, budget: { toString(): string }) {
  const b = Number(budget.toString());
  if (b <= 0) return 0;
  return (Number(spend.toString()) / b) * 100;
}

export async function evaluateAlertRulesJob() {
  const rules = await prisma.alertRule.findMany({
    where: { enabled: true },
    include: { campaign: true },
  });

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  for (const rule of rules) {
    const c = rule.campaign;
    if (c.deletedAt) continue;

    let value = 0;
    if (rule.metric === "ctr") {
      value = evalCtr(c.clicks, c.impressions);
    } else {
      value = evalSpendRatio(c.spend, c.budget);
    }

    const thr = Number(rule.threshold);
    const triggered =
      (rule.operator === "lt" && value < thr) || (rule.operator === "gt" && value > thr);

    if (!triggered) continue;

    const recent = await prisma.alert.findFirst({
      where: { ruleId: rule.id, createdAt: { gte: hourAgo } },
    });
    if (recent) continue;

    const title =
      rule.metric === "ctr" ? `CTR threshold: ${c.name}` : `Budget threshold: ${c.name}`;
    const body =
      rule.metric === "ctr"
        ? `CTR is ${value.toFixed(3)}% (rule: ${rule.operator} ${thr}%).`
        : `Spend is ${value.toFixed(1)}% of budget (rule: ${rule.operator} ${thr}%).`;

    const alert = await prisma.alert.create({
      data: {
        campaignId: c.id,
        ruleId: rule.id,
        title,
        body,
        severity: "warning",
      },
    });

    try {
      getIo().to("authenticated").emit("notification:new", {
        id: alert.id,
        title: alert.title,
        body: alert.body,
        severity: alert.severity,
        createdAt: alert.createdAt.toISOString(),
      });
    } catch {
    }
  }
}

export async function startAlertInfrastructure() {
  try {
    redis = new Redis({
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      maxRetriesPerRequest: null,
    });
    await redis.ping();

    const connection = redis;

    alertQueue = new Queue("maddesigner-alerts", { connection });

    worker = new Worker(
      "maddesigner-alerts",
      async () => {
        await evaluateAlertRulesJob();
      },
      { connection },
    );

    worker.on("failed", (job, err) => {
      console.error("[alerts] job failed", job?.id, err);
    });

    await alertQueue.add(
      "evaluate-rules",
      {},
      {
        repeat: { every: 60_000 },
        jobId: "maddesigner-repeat-eval",
        removeOnComplete: true,
      },
    );

    console.info("[alerts] BullMQ worker + scheduler started");
  } catch (e) {
    console.warn("[alerts] Redis/BullMQ unavailable — real-time alert jobs disabled:", e);
  }
}

export async function shutdownAlertInfrastructure() {
  await worker?.close();
  worker = null;
  await alertQueue?.close();
  alertQueue = null;
  if (redis) {
    await redis.quit();
    redis = null;
  }
}
