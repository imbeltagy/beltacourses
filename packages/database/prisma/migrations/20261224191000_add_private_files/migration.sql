-- CreateEnum
CREATE TYPE "FileVisibility" AS ENUM ('public', 'private');

-- AlterTable
ALTER TABLE "files" ADD COLUMN     "linked_at" TIMESTAMP(3),
ADD COLUMN     "uploaded_by" TEXT,
ADD COLUMN     "visibility" "FileVisibility" NOT NULL DEFAULT 'public',
ALTER COLUMN "url" DROP NOT NULL;

-- Every file so far is public and counts as used.
UPDATE "files" SET "linked_at" = "created_at";
ALTER TABLE "files" ALTER COLUMN "visibility" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "files_url_idx" ON "files"("url");
