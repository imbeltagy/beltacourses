"use client";

import type { AcademyTabsQuery } from "../../../../components/academy-tabs/types";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { AcademyDetails } from "./academy-details";

export function AcademyDetailsContent({
  id,
  query,
}: {
  id: string;
  query: AcademyTabsQuery;
}) {
  return (
    <div className="mx-auto w-full max-w-[1536px] px-4 py-6 sm:px-6">
      <RequireConfirmedEmail>
        <AcademyDetails id={id} query={query} />
      </RequireConfirmedEmail>
    </div>
  );
}
