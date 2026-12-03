ALTER TABLE "Certificate"
  ADD COLUMN "recipientEmail" VARCHAR(255),
  ADD COLUMN "description" TEXT;

UPDATE "Certificate" AS c
SET "recipientEmail" = o."email"
FROM "Organization" AS o
WHERE c."organizationId" = o."id"
  AND c."recipientEmail" IS NULL;

ALTER TABLE "Certificate"
  ALTER COLUMN "recipientEmail" SET NOT NULL;
