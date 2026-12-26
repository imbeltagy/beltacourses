"use client";

import { cn } from "@repo/frontend/utils";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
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
    <div className="bg-secondary flex flex-1 flex-col">
      <div
        className={cn(
          "mx-auto w-full flex-1 px-4 pt-8 pb-16 sm:px-6",
          NARROW_PAGE_WIDTH,
        )}
      >
        <RequireConfirmedEmail area="teaching">
          {id ? (
            <CourseDetails id={id} query={query} />
          ) : (
            <CourseUnavailable reason="notFound" />
          )}
        </RequireConfirmedEmail>
      </div>
    </div>
  );
}
