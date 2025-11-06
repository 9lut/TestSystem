/*
  Warnings:

  - You are about to drop the column `imageUrl` on the `Ticket` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Ticket" DROP COLUMN "imageUrl",
ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedBy" INTEGER,
ADD COLUMN     "imageUrls" TEXT[],
ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;
