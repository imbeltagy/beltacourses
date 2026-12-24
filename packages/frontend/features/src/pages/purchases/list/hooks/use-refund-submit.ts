"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRequestRefund } from "../../../../api/hooks/purchases/request-refund-hook";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import type { RefundInputs } from "./refund-schema";
import { useRefundForm } from "./use-refund-form";

export function useRefundSubmit({
  purchaseId,
  onSent,
}: {
  purchaseId: string;
  onSent: () => void;
}) {
  const t = useTranslations("purchases");
  const tErrors = useTranslations("errors");
  const { mutateAsync: requestRefund } = useRequestRefund();
  const form = useRefundForm();

  const submit: SubmitHandler<RefundInputs> = async ({ reason }) => {
    const result = await requestRefund({ purchaseId, reason });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "requestRefund"),
      });
      return;
    }

    toast.success(t("requestSent"));
    onSent();
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
