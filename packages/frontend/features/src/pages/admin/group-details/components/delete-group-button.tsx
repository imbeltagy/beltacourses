"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useDeleteGroup } from "../../../../api/hooks/groups/delete-group-hook";
import { ConfirmDeleteButton } from "../../../../components/confirm-delete-button";
import { localizeError } from "../../../../utils/localize-error";

export function DeleteGroupButton({ groupId }: { groupId: string }) {
  const t = useTranslations("admin.groups");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const router = useRouter();
  const { mutateAsync: deleteGroup } = useDeleteGroup();

  return (
    <ConfirmDeleteButton
      label={t("delete")}
      onConfirm={async () => {
        const result = await deleteGroup(groupId);

        if (!result.success) {
          toast.danger(localizeError(tErrors, result.error, "deleteGroup"));
          return;
        }

        toast.success(tActions("groupDeleted"));
        router.replace("/groups");
      }}
    />
  );
}
