import { useTranslations } from "next-intl";
import type { CatalogueCourse } from "../types/api/catalogue";

/** Who a course is by: its teacher, its academy, or both. */
export function useByline() {
  const t = useTranslations("catalogue");

  return ({ author, academy }: Pick<CatalogueCourse, "author" | "academy">) => {
    const teacher = author?.name;
    const school = academy?.name;
    if (teacher && school) return t("teacherAt", { teacher, academy: school });

    return teacher ?? school ?? "";
  };
}
