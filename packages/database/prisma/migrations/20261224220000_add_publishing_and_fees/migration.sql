-- CreateEnum
CREATE TYPE "SellerType" AS ENUM ('teacher', 'academy');

-- AlterTable
ALTER TABLE "academy_invitations" ADD COLUMN     "profit_share" INTEGER;

-- AlterTable
ALTER TABLE "academy_members" ADD COLUMN     "profit_share" INTEGER;

-- AlterTable
ALTER TABLE "courses" ADD COLUMN     "closed_at" TIMESTAMP(3),
ADD COLUMN     "published_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "platform_fees" (
    "seller_type" "SellerType" NOT NULL,
    "percent" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_fees_pkey" PRIMARY KEY ("seller_type")
);

-- CreateIndex
CREATE INDEX "courses_status_published_at_id_idx" ON "courses"("status", "published_at", "id");

-- Both fees start at 20%.
INSERT INTO "platform_fees" ("seller_type", "percent") VALUES ('teacher', 20), ('academy', 20);
