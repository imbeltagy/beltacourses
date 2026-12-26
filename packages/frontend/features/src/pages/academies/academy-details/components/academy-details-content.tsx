"use client";

import type { AcademyTabsQuery } from "../../../../components/academy-tabs/types";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { CLIENT_PAGE } from "../../../../configs/page-width";
import { AcademyDetails } from "./academy-details";

export function AcademyDetailsContent({
  id,
  query,
}: {
  id: string;
  query: AcademyTabsQuery;
}) {
  return (
    <div className={CLIENT_PAGE}>
      <RequireConfirmedEmail>
        <AcademyDetails id={id} query={query} />
      </RequireConfirmedEmail>
    </div>
  );
}
