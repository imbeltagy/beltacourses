"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdatePlatformFees } from "../../../../api/hooks/fees/update-platform-fees-hook";
import type { PlatformFees } from "../../../../types/api/fees";
import { localizeError } from "../../../../utils/localize-error";
import { toPercent } from "../../../../utils/percent";
import type { FeesInputs } from "./fees-schema";
import { useFeesForm } from "./use-fees-form";

export function useFeesSubmit({
  fees,
  onSaved,
}: {
  fees: PlatformFees;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateFees } = useUpdatePlatformFees();
  const form = useFeesForm(fees);

  const submit: SubmitHandler<FeesInputs> = async ({ teacher, academy }) => {
    const result = await updateFees({
      teacher: toPercent(teacher),
      academy: toPercent(academy),
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateFees"),
      });
      return;
    }

    toast.success(tActions("feesSaved"));
    onSaved();
  };

  return { form, onSubmit: form.handleSubmit(submit) };
}
