import { ApiClient } from "@repo/frontend/utils/api-client";
import { putProfitShareEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function setProfitShareAction({
  academyId,
  userId,
  profitShare,
  locale,
}: {
  academyId: string;
  userId: string;
  profitShare: number;
  locale: string;
}): Promise<ActionResult> {
  const result = await ApiClient.put(
    putProfitShareEndpoint(academyId, userId),
    { profit_share: profitShare },
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
