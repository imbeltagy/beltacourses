"use client";

import { useGetCatalogueAcademy } from "../../../../api/hooks/catalogue/get-catalogue-academy-hook";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import { AcademyPage } from "./academy-page";

export function AcademyContent({ id }: { id: string | undefined }) {
  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      {id ? <Found id={id} /> : <NotPublic kind="academy" />}
    </main>
  );
}

function Found({ id }: { id: string }) {
  const query = useGetCatalogueAcademy(id);

  return (
    <PublicResult kind="academy" query={query}>
      {(academy) => <AcademyPage academy={academy} />}
    </PublicResult>
  );
}
