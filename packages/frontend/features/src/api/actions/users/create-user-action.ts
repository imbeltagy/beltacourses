import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateUserEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CreateUserInput, User } from "../../../types/api/users";
import { toFormData } from "../../../utils/to-form-data";

export async function createUserAction(
  input: CreateUserInput,
  locale?: string,
): Promise<DataResult<User>> {
  const result = await ApiClient.post<User>(
    postCreateUserEndpoint(),
    toFormData({ ...input }),
    locale ? { headers: { "Accept-Language": locale } } : undefined,
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
