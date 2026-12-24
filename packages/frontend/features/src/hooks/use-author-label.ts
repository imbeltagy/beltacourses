import { useTranslations } from "next-intl";
import type { Course } from "../types/api/courses";

/** Who writes a course. */
export function useAuthorLabel() {
  const t = useTranslations("courses.table");

  return ({ author }: Course) =>
    author ? (author.name ?? t("deletedUser")) : t("academyStaff");
}
