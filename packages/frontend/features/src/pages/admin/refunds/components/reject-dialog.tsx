"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { EditDialog } from "../../../../components/edit-dialog";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffRefundRequestDetails } from "../../../../types/api/admin-purchases";
import { useRejectSubmit } from "../hooks/use-reject-submit";

export function RejectDialog({
  request: { id, student },
  onDecided,
  onClose,
}: {
  request: StaffRefundRequestDetails;
  /** Also called when another admin decided first: there is nothing left to do here. */
  onDecided: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("admin.refunds");
  const studentLabel = useStudentLabel();
  const { form, onSubmit } = useRejectSubmit({
    requestId: id,
    onDecided,
  });

  return (
    <EditDialog
      title={t("rejectTitle")}
      description={t("rejectBody", { student: studentLabel(student) })}
      submitLabel={t("rejectAction")}
      submitVariant="danger"
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <RHFInput name="reason" label={t("reason")} multiline rows={4} />
    </EditDialog>
  );
}
