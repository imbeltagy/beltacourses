"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getPermissionCatalogAction } from "../../actions/groups/get-permission-catalog-action";
import { queryKeys } from "../../query-keys";

export function useGetPermissionCatalog() {
  return useQuery({
    queryKey: queryKeys.groups.permissionCatalog(),
    queryFn: () => unwrap(getPermissionCatalogAction()),
  });
}
