import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchMyProfileEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UpdateCurrentUserInput, User } from "../../../types/api/users";
import { toFormData } from "../../../utils/to-form-data";

export async function updateCurrentUserAction(
  input: UpdateCurrentUserInput,
): Promise<DataResult<User>> {
  const result = await ApiClient.patch<User>(
    patchMyProfileEndpoint(),
    toFormData({ ...input }),
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
