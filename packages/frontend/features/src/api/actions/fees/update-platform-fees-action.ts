import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchPlatformFeesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { PlatformFees } from "../../../types/api/fees";

export async function updatePlatformFeesAction(
  fees: PlatformFees,
): Promise<DataResult<PlatformFees>> {
  const result = await ApiClient.patch<PlatformFees>(
    patchPlatformFeesEndpoint(),
    fees,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
