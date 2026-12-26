"use client";

import { useGetCatalogueAcademy } from "../../../../api/hooks/catalogue/get-catalogue-academy-hook";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { AcademyPage } from "./academy-page";

export function AcademyContent({ id }: { id: string | undefined }) {
  return id ? <Found id={id} /> : <NotPublic kind="academy" />;
}

function Found({ id }: { id: string }) {
  const query = useGetCatalogueAcademy(id);

  return (
    <PublicResult kind="academy" query={query}>
      {(academy) => <AcademyPage academy={academy} />}
    </PublicResult>
  );
}
