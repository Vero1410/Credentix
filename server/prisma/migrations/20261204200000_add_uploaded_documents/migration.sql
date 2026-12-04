CREATE TABLE "UploadedDocument" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'AWAITING_ANALYSIS',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UploadedDocument_storageKey_key" ON "UploadedDocument"("storageKey");
CREATE INDEX "UploadedDocument_organizationId_createdAt_idx" ON "UploadedDocument"("organizationId", "createdAt");

ALTER TABLE "UploadedDocument"
  ADD CONSTRAINT "UploadedDocument_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
