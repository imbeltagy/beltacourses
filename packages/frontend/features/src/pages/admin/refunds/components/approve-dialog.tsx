"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useApproveRefund } from "../../../../api/hooks/refunds/approve-refund-hook";
import { ConfirmDialog } from "../../../../components/confirm-dialog";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffRefundRequestDetails } from "../../../../types/api/admin-purchases";
import { localizeError } from "../../../../utils/localize-error";

export function ApproveDialog({
  request: { id, student, purchase },
  onDecided,
  onClose,
}: {
  request: StaffRefundRequestDetails;
  /** Also called when another admin decided first: there is nothing left to do here. */
  onDecided: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("admin.refunds");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();
  const { mutateAsync: approveRefund, isPending } = useApproveRefund(id);

  const approve = useSubmitOnce(async () => {
    const result = await approveRefund();

    if (result.success) toast.success(tActions("refundApproved"));
    else toast.danger(localizeError(tErrors, result.error, "decideRefund"));

    if (result.success || result.error === "REFUND_ALREADY_DECIDED") {
      onDecided();
    } else onClose();
  });

  return (
    <ConfirmDialog
      title={t("approveTitle", {
        amount: priceLabel(purchase.price_cents),
        student: studentLabel(student),
      })}
      description={t("approveBody", { course: purchase.course_title })}
      confirmLabel={t("approve")}
      confirmVariant="primary"
      isOpen
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => void approve(undefined)}
    />
  );
}
