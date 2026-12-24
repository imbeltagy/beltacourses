"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { InvitableRole } from "../../../types/api/academies";
import {
  buildSendInvitationSchema,
  type SendInvitationInputs,
} from "./send-invitation-schema";

export function useSendInvitationForm(
  invitableRoles: readonly InvitableRole[],
) {
  const t = useTranslations("validation");
  const [firstRole, ...otherRoles] = invitableRoles;

  return useForm<SendInvitationInputs>({
    resolver: yupResolver(buildSendInvitationSchema(t)),
    defaultValues: {
      email: "",
      role: firstRole && otherRoles.length === 0 ? firstRole : "",
    },
  });
}
