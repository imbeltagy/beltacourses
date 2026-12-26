-- A completion is final, so one that was undone counts again.
UPDATE "lecture_completions" SET "completed_at" = "first_completed_at" WHERE "first_completed_at" IS NOT NULL;

ALTER TABLE "lecture_completions" DROP COLUMN "first_completed_at";
