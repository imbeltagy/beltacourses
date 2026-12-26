import { postRegisterInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { RegisterInvitationRequest } from "../../../types/api/auth";
import { toFormData } from "../../../utils/to-form-data";
import { registerAndLogin } from "../utils/register-and-login";

export function registerInvitationAction(
  {
    invitation_token,
    email,
    password,
    name,
    avatar,
  }: RegisterInvitationRequest,
  locale: string,
): Promise<ActionResult> {
  return registerAndLogin({
    endpoint: postRegisterInvitationEndpoint(),
    body: toFormData({
      invitation_token,
      password,
      name,
      avatar: avatar ?? undefined,
    }),
    credentials: { email, password },
    locale,
  });
}
