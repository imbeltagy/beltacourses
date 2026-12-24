-- AlterTable
ALTER TABLE "lecture_completions" ADD COLUMN     "first_completed_at" TIMESTAMP(3);

-- Every row so far was made by a completion, also one that was undone.
UPDATE "lecture_completions" SET "first_completed_at" = COALESCE("completed_at", CURRENT_TIMESTAMP);
