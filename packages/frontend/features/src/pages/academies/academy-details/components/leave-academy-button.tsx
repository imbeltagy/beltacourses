"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { ConfirmDialog } from "../../../../components/confirm-dialog";
import type { Academy } from "../../../../types/api/academies";
import { useLeaveAcademySubmit } from "../hooks/use-leave-academy-submit";

export function LeaveAcademyButton({ academy }: { academy: Academy }) {
  const t = useTranslations("academies.leave");
  const [isConfirming, setIsConfirming] = useState(false);
  const { leave, isPending } = useLeaveAcademySubmit({
    academyId: academy.id,
    onFailed: () => setIsConfirming(false),
  });

  return (
    <>
      <Button variant="outline" onPress={() => setIsConfirming(true)}>
        <LogOut aria-hidden="true" className="rtl:rotate-180" />
        {t("action")}
      </Button>
      <ConfirmDialog
        title={t("title", { academy: academy.name })}
        description={t("body")}
        confirmLabel={t("confirm")}
        isOpen={isConfirming}
        isPending={isPending}
        onClose={() => setIsConfirming(false)}
        onConfirm={leave}
      />
    </>
  );
}
