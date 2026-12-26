"use client";

import { useGetCatalogueTeacher } from "../../../../api/hooks/catalogue/get-catalogue-teacher-hook";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { TeacherPage } from "./teacher-page";

export function TeacherContent({ id }: { id: string | undefined }) {
  return id ? <Found id={id} /> : <NotPublic kind="teacher" />;
}

function Found({ id }: { id: string }) {
  const query = useGetCatalogueTeacher(id);

  return (
    <PublicResult kind="teacher" query={query}>
      {(teacher) => <TeacherPage teacher={teacher} />}
    </PublicResult>
  );
}
