import { useTranslations } from "next-intl";
import type { NamedRef } from "../types/api/courses";

export function useStudentLabel() {
  const t = useTranslations("courses.table");

  return ({ name }: NamedRef) => name ?? t("deletedUser");
}
