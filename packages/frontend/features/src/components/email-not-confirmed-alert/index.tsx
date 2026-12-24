"use client";

import { useGetCurrentUser } from "../../api/hooks/users/get-current-user-hook";
import { ConfirmEmailAlert } from "./confirm-email-alert";

export function EmailNotConfirmedAlert() {
  const { data: user } = useGetCurrentUser();

  if (!user || user.confirmed) return null;

  return <ConfirmEmailAlert key={user.id} user={user} />;
}
