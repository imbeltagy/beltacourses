"use client";

import { useTranslations } from "next-intl";
import { Dialog } from "../../../components/dialog";
import type { User } from "../../../types/api/users";
import { useChangeRoleSubmit } from "../hooks/use-change-role-submit";
import { ChangeRoleForm } from "./change-role-form";
import { ChangeRoleWarning } from "./change-role-warning";

export function ChangeRoleDialog({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const t = useTranslations("changeRole");
  const { form, chosenRole, showWarning, backToForm, changeRole, isPending } =
    useChangeRoleSubmit({ user, onClose });

  return (
    <Dialog
      title={chosenRole ? t(`confirm.title.${chosenRole}`) : t("title")}
      description={chosenRole ? t(`confirm.body.${chosenRole}`) : t("subtitle")}
      size={chosenRole ? "md" : "lg"}
      isOpen
      isPending={isPending}
      onClose={onClose}
    >
      {/* The form stays mounted: a file input cannot be given its file back. */}
      <ChangeRoleForm
        form={form}
        isHidden={chosenRole !== undefined}
        onSubmit={showWarning}
        onCancel={onClose}
      />
      {chosenRole && (
        <ChangeRoleWarning
          isPending={isPending}
          onBack={backToForm}
          onConfirm={changeRole}
        />
      )}
    </Dialog>
  );
}
