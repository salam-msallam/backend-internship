-- Add the field as nullable first so existing families are preserved.
ALTER TABLE "Family" ADD COLUMN "region" TEXT;

-- Backfill every existing family with the region selected by the administration.
UPDATE "Family" SET "region" = 'دمشق' WHERE "region" IS NULL;

-- New and existing families must always have a region after the backfill.
ALTER TABLE "Family" ALTER COLUMN "region" SET NOT NULL;
