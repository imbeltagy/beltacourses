-- CreateEnum
CREATE TYPE "CourseStatus" AS ENUM ('draft', 'published', 'closed');

-- CreateTable
CREATE TABLE "courses" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "introduction" TEXT,
    "status" "CourseStatus" NOT NULL DEFAULT 'draft',
    "price_cents" INTEGER,
    "thumbnail_id" TEXT NOT NULL,
    "thumbnail_url" TEXT NOT NULL,
    "intro_video_id" TEXT,
    "author_id" TEXT,
    "academy_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_modules" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,
    "course_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lectures" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT NOT NULL DEFAULT '',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,
    "video_id" TEXT,
    "course_id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lectures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_files" (
    "id" TEXT NOT NULL,
    "file_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "lecture_id" TEXT,

    CONSTRAINT "course_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "courses_thumbnail_id_key" ON "courses"("thumbnail_id");

-- CreateIndex
CREATE UNIQUE INDEX "courses_intro_video_id_key" ON "courses"("intro_video_id");

-- CreateIndex
CREATE INDEX "courses_author_id_idx" ON "courses"("author_id");

-- CreateIndex
CREATE INDEX "courses_academy_id_idx" ON "courses"("academy_id");

-- CreateIndex
CREATE INDEX "course_modules_course_id_idx" ON "course_modules"("course_id");

-- CreateIndex
CREATE UNIQUE INDEX "lectures_video_id_key" ON "lectures"("video_id");

-- CreateIndex
CREATE INDEX "lectures_course_id_idx" ON "lectures"("course_id");

-- CreateIndex
CREATE INDEX "lectures_module_id_idx" ON "lectures"("module_id");

-- CreateIndex
CREATE INDEX "course_files_course_id_idx" ON "course_files"("course_id");

-- CreateIndex
CREATE INDEX "course_files_lecture_id_idx" ON "course_files"("lecture_id");

-- CreateIndex
CREATE INDEX "course_files_file_id_idx" ON "course_files"("file_id");

-- AddForeignKey
ALTER TABLE "course_modules" ADD CONSTRAINT "course_modules_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "course_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_files" ADD CONSTRAINT "course_files_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_files" ADD CONSTRAINT "course_files_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

