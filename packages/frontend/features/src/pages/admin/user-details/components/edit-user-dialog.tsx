"use client";

import { useTranslations } from "next-intl";
import { EditDialog } from "../../../../components/edit-dialog";
import { ProfileFields } from "../../../../components/profile-fields";
import { useIsSuperAdmin } from "../../../../hooks/use-is-super-admin";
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
  const isSuperAdmin = useIsSuperAdmin();
  const { form, onSubmit } = useUpdateUserSubmit({ user, onSaved: onClose });

  return (
    <EditDialog
      title={t("edit")}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <ProfileFields email={user.email} />
      {isSuperAdmin && user.role === "admin" && <GroupField />}
    </EditDialog>
  );
}
