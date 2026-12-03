ALTER TABLE "RevocationLog"
  ADD COLUMN "organizationId" UUID;

UPDATE "RevocationLog" AS r
SET "organizationId" = c."organizationId"
FROM "Certificate" AS c
WHERE r."certificateRecordId" = c."id"
  AND r."organizationId" IS NULL;

ALTER TABLE "RevocationLog"
  ALTER COLUMN "organizationId" SET NOT NULL;

ALTER TABLE "RevocationLog"
  ADD CONSTRAINT "RevocationLog_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "RevocationLog_organizationId_revokedAt_idx"
  ON "RevocationLog"("organizationId", "revokedAt");
