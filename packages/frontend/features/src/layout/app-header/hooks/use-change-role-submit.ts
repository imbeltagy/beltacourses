"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRefreshSession } from "../../../api/hooks/auth/refresh-session-hook";
import { useUpdateCurrentUser } from "../../../api/hooks/users/update-current-user-hook";
import type { ApiErrorCode } from "../../../types/api/errors";
import type { RegisterableRole } from "../../../types/api/auth";
import type { User } from "../../../types/api/users";
import { localizeError } from "../../../utils/localize-error";
import { toProfileUpdate } from "../../../utils/profile-form";
import { useChangeRoleForm } from "./use-change-role-form";

const ROLE_CANNOT_BE_CHANGED: ApiErrorCode = "ROLE_CANNOT_BE_CHANGED";

export function useChangeRoleSubmit({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const t = useTranslations("actions");
  const tErrors = useTranslations("errors");
  const form = useChangeRoleForm(user);
  /** Set once the form is valid, which is when the warning shows. */
  const [chosenRole, setChosenRole] = useState<RegisterableRole>();
  const [isPending, setIsPending] = useState(false);
  const { mutateAsync: updateCurrentUser } = useUpdateCurrentUser();
  const { mutateAsync: refreshSession } = useRefreshSession();

  async function changeRole() {
    setIsPending(true);
    const result = await updateCurrentUser({
      ...toProfileUpdate(form.getValues()),
      role: chosenRole,
    });
    const isRoleSettled =
      result.success || result.error === ROLE_CANNOT_BE_CHANGED;

    // The access token still carries the old role.
    if (isRoleSettled) await refreshSession();
    setIsPending(false);

    if (result.success) {
      toast.success(t("roleChanged"));
      onClose();
      return;
    }

    const message = localizeError(tErrors, result.error, "updateCurrentUser");
    if (isRoleSettled) {
      toast.danger(message);
      onClose();
    } else {
      backToForm();
      form.setError("root", { message });
    }
  }

  function backToForm() {
    // A hidden field cannot take the focus.
    flushSync(() => setChosenRole(undefined));
    form.setFocus("name");
  }

  return {
    form,
    chosenRole,
    showWarning: form.handleSubmit(({ role }) => {
      if (role) setChosenRole(role);
    }),
    backToForm,
    changeRole,
    isPending,
  };
}
