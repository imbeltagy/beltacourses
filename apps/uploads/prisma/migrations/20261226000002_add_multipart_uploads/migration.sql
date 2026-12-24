-- CreateEnum
CREATE TYPE "FileStatus" AS ENUM ('uploading', 'ready');

-- AlterTable
ALTER TABLE "files" ADD COLUMN     "status" "FileStatus" NOT NULL DEFAULT 'ready',
ALTER COLUMN "size" SET DATA TYPE BIGINT;

-- CreateTable
CREATE TABLE "multipart_uploads" (
    "file_id" TEXT NOT NULL,
    "s3_upload_id" TEXT NOT NULL,
    "part_size" INTEGER NOT NULL,
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aborting_at" TIMESTAMP(3),

    CONSTRAINT "multipart_uploads_pkey" PRIMARY KEY ("file_id")
);

-- CreateTable
CREATE TABLE "uploaded_parts" (
    "file_id" TEXT NOT NULL,
    "part_number" INTEGER NOT NULL,
    "etag" TEXT NOT NULL,

    CONSTRAINT "uploaded_parts_pkey" PRIMARY KEY ("file_id","part_number")
);

-- CreateIndex
CREATE INDEX "multipart_uploads_last_activity_at_idx" ON "multipart_uploads"("last_activity_at");

-- AddForeignKey
ALTER TABLE "multipart_uploads" ADD CONSTRAINT "multipart_uploads_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_parts" ADD CONSTRAINT "uploaded_parts_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "multipart_uploads"("file_id") ON DELETE CASCADE ON UPDATE CASCADE;
