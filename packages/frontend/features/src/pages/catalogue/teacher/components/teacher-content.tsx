"use client";

import { useGetCatalogueTeacher } from "../../../../api/hooks/catalogue/get-catalogue-teacher-hook";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import { TeacherPage } from "./teacher-page";

export function TeacherContent({ id }: { id: string | undefined }) {
  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      {id ? <Found id={id} /> : <NotPublic kind="teacher" />}
    </main>
  );
}

function Found({ id }: { id: string }) {
  const query = useGetCatalogueTeacher(id);

  return (
    <PublicResult kind="teacher" query={query}>
      {(teacher) => <TeacherPage teacher={teacher} />}
    </PublicResult>
  );
}
