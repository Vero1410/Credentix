-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "VerificationResult" AS ENUM ('VALID', 'INVALID', 'REVOKED');

-- CreateTable
CREATE TABLE "Organization" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" UUID NOT NULL,
    "certificateId" TEXT NOT NULL,
    "organizationId" UUID NOT NULL,
    "recipientName" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "issuerName" TEXT NOT NULL,
    "issuedAt" TIMESTAMPTZ(3) NOT NULL,
    "sha256Hash" CHAR(64) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationLog" (
    "id" UUID NOT NULL,
    "searchedCertificateId" TEXT NOT NULL,
    "certificateRecordId" UUID,
    "result" "VerificationResult" NOT NULL,
    "verifiedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevocationLog" (
    "id" UUID NOT NULL,
    "certificateRecordId" UUID NOT NULL,
    "reason" TEXT,
    "revokedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevocationLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_certificateId_key" ON "Certificate"("certificateId");

-- CreateIndex
CREATE INDEX "Certificate_organizationId_recipientName_idx" ON "Certificate"("organizationId", "recipientName");

-- CreateIndex
CREATE INDEX "Certificate_organizationId_issuedAt_idx" ON "Certificate"("organizationId", "issuedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_organizationId_sha256Hash_key" ON "Certificate"("organizationId", "sha256Hash");

-- CreateIndex
CREATE INDEX "VerificationLog_searchedCertificateId_verifiedAt_idx" ON "VerificationLog"("searchedCertificateId", "verifiedAt");

-- CreateIndex
CREATE INDEX "VerificationLog_certificateRecordId_verifiedAt_idx" ON "VerificationLog"("certificateRecordId", "verifiedAt");

-- CreateIndex
CREATE INDEX "RevocationLog_certificateRecordId_revokedAt_idx" ON "RevocationLog"("certificateRecordId", "revokedAt");

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationLog" ADD CONSTRAINT "VerificationLog_certificateRecordId_fkey" FOREIGN KEY ("certificateRecordId") REFERENCES "Certificate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevocationLog" ADD CONSTRAINT "RevocationLog_certificateRecordId_fkey" FOREIGN KEY ("certificateRecordId") REFERENCES "Certificate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
