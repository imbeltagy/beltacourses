import { ApiClient } from "@repo/frontend/utils/api-client";
import { getPlatformFeesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { PlatformFees } from "../../../types/api/fees";

export async function getPlatformFeesAction(): Promise<
  DataResult<PlatformFees>
> {
  const result = await ApiClient.get<PlatformFees>(getPlatformFeesEndpoint(), {
    cache: "no-store",
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
