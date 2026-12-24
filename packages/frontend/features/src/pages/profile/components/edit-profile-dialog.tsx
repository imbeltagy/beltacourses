"use client";

import { useTranslations } from "next-intl";
import { EditDialog } from "../../../components/edit-dialog";
import { ProfileFields } from "../../../components/profile-fields";
import type { User } from "../../../types/api/users";
import { useUpdateProfileSubmit } from "../hooks/use-update-profile-submit";

export function EditProfileDialog({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const t = useTranslations("profile");
  const { form, onSubmit } = useUpdateProfileSubmit({ user, onSaved: onClose });

  return (
    <EditDialog
      title={t("edit")}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <ProfileFields email={user.email} />
    </EditDialog>
  );
}
