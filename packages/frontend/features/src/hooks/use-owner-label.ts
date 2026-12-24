import { useTranslations } from "next-intl";
import type { Course } from "../types/api/courses";

export function useOwnerLabel() {
  const t = useTranslations("courses.table");

  return ({ academy }: Course) =>
    academy ? (academy.name ?? t("deletedAcademy")) : t("ownCourse");
}
