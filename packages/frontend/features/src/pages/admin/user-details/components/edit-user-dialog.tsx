"use client";

import { useTranslations } from "next-intl";
import { EditDialog } from "../../../../components/edit-dialog";
import { ProfileFields } from "../../../../components/profile-fields";
import type { User } from "../../../../types/api/users";
import { useUpdateUserSubmit } from "../hooks/use-update-user-submit";
import { GroupField } from "./group-field";

export function EditUserDialog({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const t = useTranslations("admin.users");
  const { form, onSubmit } = useUpdateUserSubmit({ user, onSaved: onClose });

  return (
    <EditDialog
      title={t("edit")}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <ProfileFields email={user.email} />
      {user.role === "admin" && <GroupField />}
    </EditDialog>
  );
}
