CREATE TABLE IF NOT EXISTS "WorkspaceMember" (
  "email" TEXT NOT NULL,
  "subject" TEXT,
  "grantsJson" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("email")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WorkspaceMember_subject_key" ON "WorkspaceMember"("subject");

CREATE TABLE IF NOT EXISTS "WorkspaceContent" (
  "site" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "draftJson" TEXT,
  "publishedJson" TEXT,
  "revision" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceContent_pkey" PRIMARY KEY ("site", "key")
);

CREATE TABLE IF NOT EXISTS "WorkspaceRelease" (
  "id" TEXT NOT NULL,
  "site" TEXT NOT NULL,
  "snapshotJson" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkspaceRelease_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "WorkspaceRelease_site_createdAt_idx" ON "WorkspaceRelease"("site", "createdAt");

CREATE TABLE IF NOT EXISTS "WorkspaceSite" (
  "site" TEXT NOT NULL,
  "releaseId" TEXT NOT NULL,
  CONSTRAINT "WorkspaceSite_pkey" PRIMARY KEY ("site")
);

CREATE TABLE IF NOT EXISTS "WorkspaceLeadState" (
  "site" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "status" TEXT,
  "assignedTo" TEXT,
  "note" TEXT,
  "archivedAt" TIMESTAMP(3),
  "revision" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceLeadState_pkey" PRIMARY KEY ("site", "recordId")
);
CREATE INDEX IF NOT EXISTS "WorkspaceLeadState_site_archivedAt_updatedAt_idx"
  ON "WorkspaceLeadState"("site", "archivedAt", "updatedAt");
ALTER TABLE "AdminImage" ADD COLUMN IF NOT EXISTS "site" TEXT NOT NULL DEFAULT 'jetour';

