-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "settings" JSONB;

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT,
    "website" TEXT,
    "notes" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "clients_name_idx" ON "clients"("name");

-- Add nullable FK column
ALTER TABLE "campaigns" ADD COLUMN IF NOT EXISTS "client_id" UUID;

-- Backfill clients from existing campaign.client strings
INSERT INTO "clients" ("id", "name", "created_at", "updated_at")
SELECT gen_random_uuid(), x.client_name, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (
    SELECT DISTINCT TRIM("client") AS client_name
    FROM "campaigns"
    WHERE "client" IS NOT NULL AND TRIM("client") <> ''
) AS x;

-- Ensure at least one client exists (empty campaigns table edge case)
INSERT INTO "clients" ("id", "name", "created_at", "updated_at")
SELECT gen_random_uuid(), 'Default Client', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "clients" LIMIT 1);

-- Map campaigns -> clients by name
UPDATE "campaigns" AS c
SET "client_id" = cl.id
FROM "clients" AS cl
WHERE TRIM(c."client") = cl."name" AND c."client_id" IS NULL;

-- Any remaining nulls attach to first client
UPDATE "campaigns" c
SET "client_id" = (SELECT id FROM "clients" ORDER BY "created_at" ASC LIMIT 1)
WHERE c."client_id" IS NULL;

ALTER TABLE "campaigns" ALTER COLUMN "client_id" SET NOT NULL;

DROP INDEX IF EXISTS "campaigns_client_idx";

ALTER TABLE "campaigns" DROP COLUMN IF EXISTS "client";

ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "campaigns_client_id_idx" ON "campaigns"("client_id");

-- Creative briefs
CREATE TABLE "creative_briefs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" TEXT,
    "form_input" JSONB NOT NULL,
    "ai_output" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creative_briefs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "creative_briefs_user_id_created_at_idx" ON "creative_briefs"("user_id", "created_at" DESC);

ALTER TABLE "creative_briefs" ADD CONSTRAINT "creative_briefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
