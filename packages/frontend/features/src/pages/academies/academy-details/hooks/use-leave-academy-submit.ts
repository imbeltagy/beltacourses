"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useLeaveAcademy } from "../../../../api/hooks/academies/leave-academy-hook";
import { localizeError } from "../../../../utils/localize-error";

export function useLeaveAcademySubmit({
  academyId,
  onFailed,
}: {
  academyId: string;
  onFailed: () => void;
}) {
  const router = useRouter();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const {
    mutateAsync: leaveAcademy,
    isPending,
    data: lastResult,
  } = useLeaveAcademy(academyId);

  async function leave() {
    const result = await leaveAcademy();

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "leaveAcademy"));
      onFailed();
      return;
    }

    toast.success(tActions("academyLeft"));
    router.replace("/");
  }

  return {
    leave,
    // Stays pending after success, until the home page loads.
    isPending: isPending || lastResult?.success === true,
  };
}
