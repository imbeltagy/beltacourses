import { ApiClient } from "@repo/frontend/utils/api-client";
import { putCoursePriceEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function setCoursePriceAction(
  courseId: string,
  priceCents: number,
): Promise<ActionResult> {
  const result = await ApiClient.put(putCoursePriceEndpoint(courseId), {
    price_cents: priceCents,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
