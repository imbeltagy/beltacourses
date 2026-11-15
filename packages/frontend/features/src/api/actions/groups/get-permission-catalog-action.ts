import { ApiClient } from "@repo/frontend/utils/api-client";
import { getGroupPermissionsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { PermissionCatalog } from "../../../types/api/groups";

export async function getPermissionCatalogAction(): Promise<
  DataResult<PermissionCatalog>
> {
  const result = await ApiClient.get<PermissionCatalog>(
    getGroupPermissionsEndpoint(),
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
