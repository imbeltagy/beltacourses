"use client";

import { useTranslations } from "next-intl";
import { EditDialog } from "../../../../components/edit-dialog";
import { GroupFields } from "../../../../components/group-form/group-fields";
import type { Group } from "../../../../types/api/groups";
import { useUpdateGroupSubmit } from "../hooks/use-update-group-submit";

export function EditGroupDialog({
  group,
  onClose,
}: {
  group: Group;
  onClose: () => void;
}) {
  const t = useTranslations("admin.groups");
  const { form, onSubmit } = useUpdateGroupSubmit({ group, onSaved: onClose });

  return (
    <EditDialog
      title={t("edit")}
      size="xl"
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <GroupFields />
    </EditDialog>
  );
}
