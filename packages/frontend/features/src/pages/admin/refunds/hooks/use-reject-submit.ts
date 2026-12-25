"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRejectRefund } from "../../../../api/hooks/refunds/reject-refund-hook";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import type { RejectInputs } from "./reject-schema";
import { useRejectForm } from "./use-reject-form";

export function useRejectSubmit({
  requestId,
  onDecided,
}: {
  requestId: string;
  /** Also called when another admin decided first: there is nothing left to do here. */
  onDecided: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: rejectRefund } = useRejectRefund(requestId);
  const form = useRejectForm();

  const submit: SubmitHandler<RejectInputs> = async ({ reason }) => {
    const result = await rejectRefund(reason);

    if (result.success) {
      toast.success(tActions("refundRejected"));
      onDecided();
      return;
    }

    const message = localizeError(tErrors, result.error, "decideRefund");
    if (result.error === "REFUND_ALREADY_DECIDED") {
      toast.danger(message);
      onDecided();
      return;
    }
    form.setError("root", { message });
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
