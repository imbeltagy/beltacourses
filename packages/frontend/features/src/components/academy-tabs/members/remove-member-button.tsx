"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, toast } from "@repo/frontend/ui";
import { useRemoveAcademyMember } from "../../../api/hooks/academies/remove-academy-member-hook";
import type { Academy, AcademyMember } from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";
import { ConfirmDialog } from "../../confirm-dialog";

export function RemoveMemberButton({
  academy,
  member: { user },
}: {
  academy: Academy;
  member: AcademyMember;
}) {
  const t = useTranslations("academies.members");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const [isConfirming, setIsConfirming] = useState(false);
  const { mutateAsync: removeMember, isPending } = useRemoveAcademyMember(
    academy.id,
  );

  async function remove() {
    const result = await removeMember(user.id);

    setIsConfirming(false);
    if (result.success) {
      toast.success(tActions("memberRemoved"));
    } else {
      toast.danger(localizeError(tErrors, result.error, "removeAcademyMember"));
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        aria-label={t("removeNamed", { name: user.name })}
        onPress={() => setIsConfirming(true)}
      >
        {t("remove")}
      </Button>
      <ConfirmDialog
        title={t("removeTitle", { name: user.name })}
        description={t("removeBody", { academy: academy.name })}
        confirmLabel={t("removeConfirm")}
        isOpen={isConfirming}
        isPending={isPending}
        onClose={() => setIsConfirming(false)}
        onConfirm={remove}
      />
    </>
  );
}
