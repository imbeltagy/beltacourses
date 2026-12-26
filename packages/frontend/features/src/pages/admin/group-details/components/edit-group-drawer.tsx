"use client";

import { useTranslations } from "next-intl";
import { FormDrawer } from "../../../../components/form-drawer";
import { GroupFields } from "../../../../components/group-form/group-fields";
import type { Group } from "../../../../types/api/groups";
import { useUpdateGroupSubmit } from "../hooks/use-update-group-submit";

export function EditGroupDrawer({
  group,
  onClose,
}: {
  group: Group;
  onClose: () => void;
}) {
  const t = useTranslations("admin.groups");
  const tCommon = useTranslations("common");
  const submission = useUpdateGroupSubmit({ group, onSaved: onClose });

  return (
    <FormDrawer
      {...submission}
      title={t("edit")}
      submitLabel={tCommon("saveChanges")}
      onClose={onClose}
    >
      <GroupFields />
    </FormDrawer>
  );
}
