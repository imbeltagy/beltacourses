import { postRegisterAcademyEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { RegisterAcademyRequest } from "../../../types/api/auth";
import { toFormData } from "../../../utils/to-form-data";
import { registerAndLogin } from "../utils/register-and-login";

export function registerAcademyAction(
  {
    email,
    password,
    name,
    avatar,
    academy_name,
    academy_description,
    academy_logo,
  }: RegisterAcademyRequest,
  locale: string,
): Promise<ActionResult> {
  return registerAndLogin({
    endpoint: postRegisterAcademyEndpoint(),
    body: toFormData({
      email,
      password,
      name,
      avatar: avatar ?? undefined,
      academy_name,
      academy_description,
      academy_logo: academy_logo ?? undefined,
    }),
    credentials: { email, password },
    locale,
  });
}
