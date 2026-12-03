ALTER TABLE "Organization"
  ADD COLUMN "adminName" VARCHAR(100),
  ADD COLUMN "email" VARCHAR(255),
  ADD COLUMN "passwordHash" TEXT;

-- Existing organizations cannot be safely assigned passwords or email addresses.
-- This migration fails rather than creating unusable or duplicate accounts.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Organization" LIMIT 1) THEN
    RAISE EXCEPTION 'Organization auth fields require manual migration for existing organizations';
  END IF;
END $$;

ALTER TABLE "Organization"
  ALTER COLUMN "adminName" SET NOT NULL,
  ALTER COLUMN "email" SET NOT NULL,
  ALTER COLUMN "passwordHash" SET NOT NULL;

CREATE UNIQUE INDEX "Organization_email_key" ON "Organization"("email");
