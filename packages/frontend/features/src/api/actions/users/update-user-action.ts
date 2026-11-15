import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchUserByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UpdateUserInput, User } from "../../../types/api/users";
import { toFormData } from "../../../utils/to-form-data";

export async function updateUserAction(
  id: string,
  input: UpdateUserInput,
): Promise<DataResult<User>> {
  const result = await ApiClient.patch<User>(
    patchUserByIdEndpoint(id),
    toFormData({ ...input }),
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
