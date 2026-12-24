"use client";

import { useGetCatalogueCourse } from "../../../../api/hooks/catalogue/get-catalogue-course-hook";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import { CoursePage } from "./course-page";

export function CourseContent({ id }: { id: string | undefined }) {
  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      {id ? <Found id={id} /> : <NotPublic kind="course" />}
    </main>
  );
}

function Found({ id }: { id: string }) {
  const query = useGetCatalogueCourse(id);

  return (
    <PublicResult kind="course" query={query}>
      {(course) => <CoursePage course={course} />}
    </PublicResult>
  );
}
