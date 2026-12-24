"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCatalogueAcademyAction } from "../../actions/catalogue/get-catalogue-academy-action";
import { queryKeys } from "../../query-keys";

export function useGetCatalogueAcademy(academyId: string) {
  return useQuery({
    queryKey: queryKeys.catalogue.academy(academyId),
    queryFn: () => unwrap(getCatalogueAcademyAction(academyId)),
  });
}
