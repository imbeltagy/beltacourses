"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCatalogueTeacherAction } from "../../actions/catalogue/get-catalogue-teacher-action";
import { queryKeys } from "../../query-keys";

export function useGetCatalogueTeacher(teacherId: string) {
  return useQuery({
    queryKey: queryKeys.catalogue.teacher(teacherId),
    queryFn: () => unwrap(getCatalogueTeacherAction(teacherId)),
  });
}
