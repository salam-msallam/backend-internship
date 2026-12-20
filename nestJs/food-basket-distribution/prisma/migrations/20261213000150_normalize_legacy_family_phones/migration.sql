BEGIN;

-- The unique index was introduced before phone normalization. Drop it inside
-- this transaction so equivalent legacy formats can be normalized first.
DROP INDEX IF EXISTS "Family_phone_key";

WITH normalized AS (
  SELECT
    "id",
    regexp_replace("phone", '[[:space:]()-]', '', 'g') AS cleaned_phone
  FROM "Family"
),
converted AS (
  SELECT
    "id",
    CASE
      -- Local Syrian mobile format: 09XXXXXXXX -> +9639XXXXXXXX
      WHEN cleaned_phone ~ '^09[0-9]{8}$'
        THEN '+963' || substring(cleaned_phone FROM 2)
      -- International format without the leading plus sign.
      WHEN cleaned_phone ~ '^963[0-9]{9}$'
        THEN '+' || cleaned_phone
      -- International format with the 00 dialing prefix.
      WHEN cleaned_phone ~ '^00963[0-9]{9}$'
        THEN '+' || substring(cleaned_phone FROM 3)
      ELSE cleaned_phone
    END AS normalized_phone
  FROM normalized
)
UPDATE "Family" AS family
SET
  "phone" = converted.normalized_phone,
  "updatedAt" = CURRENT_TIMESTAMP
FROM converted
WHERE
  family."id" = converted."id"
  AND family."phone" <> converted.normalized_phone;

-- Do not silently merge or delete families if two legacy formats resolve to
-- the same number. Abort the migration and require manual data correction.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "Family"
    GROUP BY "phone"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot normalize family phones: duplicate phone numbers remain after conversion';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "Family"
    WHERE "phone" !~ '^[+]963[0-9]{9}$'
  ) THEN
    RAISE EXCEPTION
      'Cannot add the Syrian phone constraint: invalid legacy phone numbers remain';
  END IF;
END
$$;

CREATE UNIQUE INDEX "Family_phone_key" ON "Family"("phone");

COMMIT;
