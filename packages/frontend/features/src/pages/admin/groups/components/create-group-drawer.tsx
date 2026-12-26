"use client";

import { useTranslations } from "next-intl";
import { FormDrawer } from "../../../../components/form-drawer";
import { GroupFields } from "../../../../components/group-form/group-fields";
import { useCreateGroupSubmit } from "../hooks/use-create-group-submit";

export function CreateGroupDrawer({ onClose }: { onClose: () => void }) {
  const t = useTranslations("admin.groups");
  const submission = useCreateGroupSubmit();

  return (
    <FormDrawer
      {...submission}
      title={t("create.title")}
      description={t("create.description")}
      submitLabel={t("form.create")}
      onClose={onClose}
    >
      <GroupFields />
    </FormDrawer>
  );
}
