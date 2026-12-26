import { postRegisterEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { RegisterRequest } from "../../../types/api/auth";
import { toFormData } from "../../../utils/to-form-data";
import { registerAndLogin } from "../utils/register-and-login";

export function registerAction(
  { email, password, name, role, avatar }: RegisterRequest,
  locale: string,
): Promise<ActionResult> {
  return registerAndLogin({
    endpoint: postRegisterEndpoint(),
    body: toFormData({
      email,
      password,
      name,
      role,
      avatar: avatar ?? undefined,
    }),
    credentials: { email, password },
    locale,
  });
}
