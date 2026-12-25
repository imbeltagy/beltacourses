-- The files move to the upload service's own database. Refuse to drop them until
-- `pnpm --filter uploads run db:copy-files` has copied every one.
DO $$
DECLARE
  copied_at timestamp(3);
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "files") THEN
    RETURN;
  END IF;
  IF to_regclass('files_copied') IS NOT NULL THEN
    EXECUTE 'SELECT max(copied_at) FROM files_copied' INTO copied_at;
  END IF;
  IF copied_at IS NULL OR EXISTS (
    SELECT 1 FROM "files"
    WHERE greatest("created_at", "linked_at", "deleted_at") > copied_at
  ) THEN
    RAISE EXCEPTION 'The table "files" holds files the upload service does not have. Stop the apps, then run: (1) pnpm --filter uploads run db:deploy (2) pnpm --filter uploads run db:copy-files (3) pnpm --filter @repo/db exec prisma migrate resolve --rolled-back 20261226000000_move_files_to_uploads (4) pnpm --filter @repo/db run db:deploy';
  END IF;
END $$;

-- AlterTable
ALTER TABLE "users" ADD COLUMN "avatar_url" TEXT;
ALTER TABLE "academies" ADD COLUMN "logo_url" TEXT;

UPDATE "users" SET "avatar_url" = "files"."url" FROM "files" WHERE "files"."id" = "users"."avatar_id";
UPDATE "academies" SET "logo_url" = "files"."url" FROM "files" WHERE "files"."id" = "academies"."logo_id";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_avatar_id_fkey";
ALTER TABLE "academies" DROP CONSTRAINT "academies_logo_id_fkey";

-- DropTable
DROP TABLE "files";
DROP TABLE IF EXISTS "files_copied";

-- DropEnum
DROP TYPE "FileVisibility";
