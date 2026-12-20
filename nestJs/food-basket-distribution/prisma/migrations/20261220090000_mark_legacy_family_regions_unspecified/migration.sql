-- Only families that existed before the required region field was introduced
-- received the placeholder "Damascus" value. Mark those records as unknown
-- without changing families registered later with Damascus as their real region.
UPDATE "Family"
SET
  "region" = 'غير محدد',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE
  "region" = 'دمشق'
  AND "createdAt" <= (
    SELECT "finished_at"
    FROM "_prisma_migrations"
    WHERE
      "migration_name" = '20261215000100_add_required_family_region'
      AND "finished_at" IS NOT NULL
    ORDER BY "finished_at" DESC
    LIMIT 1
  );
