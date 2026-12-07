ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "assignedTo" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "adminNote" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "branch" TEXT;

CREATE INDEX IF NOT EXISTS "Lead_archivedAt_createdAt_idx" ON "Lead"("archivedAt", "createdAt");

CREATE TABLE IF NOT EXISTS "AdminAudit" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "action" TEXT NOT NULL,
  "resource" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AdminAudit_resource_recordId_createdAt_idx"
  ON "AdminAudit"("resource", "recordId", "createdAt");

CREATE TABLE IF NOT EXISTS "AdminDraft" (
  "kind" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "payloadJson" TEXT NOT NULL,
  "baseUpdatedAt" TIMESTAMP(3),
  "version" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("kind", "recordId")
);
CREATE INDEX IF NOT EXISTS "AdminDraft_updatedAt_idx" ON "AdminDraft"("updatedAt");

CREATE TABLE IF NOT EXISTS "AdminRevision" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "kind" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "payloadJson" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AdminRevision_kind_recordId_createdAt_idx"
  ON "AdminRevision"("kind", "recordId", "createdAt");

CREATE TABLE IF NOT EXISTS "AdminImage" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "bytes" BYTEA NOT NULL,
  "actor" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "publishedAt" TIMESTAMP(3)
);
