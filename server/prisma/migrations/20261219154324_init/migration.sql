-- CreateEnum
CREATE TYPE "ScanType" AS ENUM ('MESSAGE', 'URL', 'CALL');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ScanStatus" AS ENUM ('COMPLETED', 'FAILED', 'PROCESSING');

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "authId" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "scanType" "ScanType" NOT NULL,
    "riskLevel" "RiskLevel" NOT NULL DEFAULT 'UNKNOWN',
    "status" "ScanStatus" NOT NULL DEFAULT 'PROCESSING',
    "explanation" TEXT,
    "findings" JSONB,
    "recommendations" JSONB,
    "inputHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThreatIndicator" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "evidence" TEXT,
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ThreatIndicator_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Profile_authId_key" ON "Profile"("authId");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_email_key" ON "Profile"("email");

-- CreateIndex
CREATE INDEX "ScanReport_userId_createdAt_idx" ON "ScanReport"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ScanReport_scanType_riskLevel_idx" ON "ScanReport"("scanType", "riskLevel");

-- CreateIndex
CREATE INDEX "ThreatIndicator_type_value_idx" ON "ThreatIndicator"("type", "value");

-- CreateIndex
CREATE INDEX "ThreatIndicator_reportId_idx" ON "ThreatIndicator"("reportId");

-- AddForeignKey
ALTER TABLE "ScanReport" ADD CONSTRAINT "ScanReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThreatIndicator" ADD CONSTRAINT "ThreatIndicator_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ScanReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
