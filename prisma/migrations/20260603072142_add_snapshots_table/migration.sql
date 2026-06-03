/*
  Warnings:

  - A unique constraint covering the columns `[shop]` on the table `Session` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "Snapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataJson" TEXT NOT NULL,
    "snapshotType" TEXT NOT NULL DEFAULT 'manual',
    "fileSize" INTEGER,
    CONSTRAINT "Snapshot_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Session" ("shop") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Snapshot_shop_createdAt_idx" ON "Snapshot"("shop", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Session_shop_key" ON "Session"("shop");
