"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useDeleteUser } from "../../../../api/hooks/users/delete-user-hook";
import { ConfirmDeleteButton } from "../../../../components/confirm-delete-button";
import { localizeError } from "../../../../utils/localize-error";

export function DeleteUserButton({ userId }: { userId: string }) {
  const t = useTranslations("admin.users");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const router = useRouter();
  const { mutateAsync: deleteUser } = useDeleteUser();

  return (
    <ConfirmDeleteButton
      label={t("delete")}
      onConfirm={async () => {
        const result = await deleteUser(userId);

        if (!result.success) {
          toast.danger(localizeError(tErrors, result.error, "deleteUser"));
          return;
        }

        toast.success(tActions("userDeleted"));
        router.replace("/users");
      }}
    />
  );
}
