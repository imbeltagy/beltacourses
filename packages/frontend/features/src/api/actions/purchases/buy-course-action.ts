import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCoursePurchaseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Purchase } from "../../../types/api/purchases";

export async function buyCourseAction(
  courseId: string,
): Promise<DataResult<Purchase>> {
  const result = await ApiClient.post<Purchase>(
    postCoursePurchaseEndpoint(courseId),
    {},
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
