"use client";

import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import type { CourseQuery } from "../constants";
import { CourseDetails } from "./course-details";
import { CourseUnavailable } from "./course-unavailable";

export function CourseDetailsContent({
  id,
  query,
}: {
  id: string | undefined;
  query: CourseQuery;
}) {
  return (
    <div className="mx-auto w-full max-w-[1536px] px-4 py-6 sm:px-6">
      <RequireConfirmedEmail area="teaching">
        {id ? (
          <CourseDetails id={id} query={query} />
        ) : (
          <CourseUnavailable reason="notFound" />
        )}
      </RequireConfirmedEmail>
    </div>
  );
}
