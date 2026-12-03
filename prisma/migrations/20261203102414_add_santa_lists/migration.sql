-- CreateTable
CREATE TABLE "SantaList" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SantaList_pkey" PRIMARY KEY ("id")
);

-- Seed default list for existing rows
INSERT INTO "SantaList" ("id", "name", "createdAt", "updatedAt")
VALUES ('default_main_list', 'Listă principală', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- AlterTable: add nullable first, backfill, then require
ALTER TABLE "Participant" ADD COLUMN "listId" TEXT;
ALTER TABLE "Restriction" ADD COLUMN "listId" TEXT;

UPDATE "Participant" SET "listId" = 'default_main_list' WHERE "listId" IS NULL;
UPDATE "Restriction" SET "listId" = 'default_main_list' WHERE "listId" IS NULL;

ALTER TABLE "Participant" ALTER COLUMN "listId" SET NOT NULL;
ALTER TABLE "Restriction" ALTER COLUMN "listId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Participant_listId_idx" ON "Participant"("listId");
CREATE INDEX "Restriction_listId_idx" ON "Restriction"("listId");

-- AddForeignKey
ALTER TABLE "Participant" ADD CONSTRAINT "Participant_listId_fkey" FOREIGN KEY ("listId") REFERENCES "SantaList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Restriction" ADD CONSTRAINT "Restriction_listId_fkey" FOREIGN KEY ("listId") REFERENCES "SantaList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
