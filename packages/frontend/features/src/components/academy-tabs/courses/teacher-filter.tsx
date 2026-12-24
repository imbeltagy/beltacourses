"use client";

import { useTranslations } from "next-intl";
import { useListAcademyMembers } from "../../../api/hooks/academies/list-academy-members-hook";
import { TableFilter } from "../../table-filter";

export function TeacherFilter({ academyId }: { academyId: string }) {
  const t = useTranslations("courses.list");
  const { data } = useListAcademyMembers(academyId, {
    role: "teacher",
    limit: 100,
  });

  return (
    <TableFilter
      name="author_id"
      label={t("filterByTeacher")}
      allLabel={t("allTeachers")}
      options={(data?.data ?? []).map(({ user }) => ({
        id: user.id,
        label: user.name,
      }))}
    />
  );
}
