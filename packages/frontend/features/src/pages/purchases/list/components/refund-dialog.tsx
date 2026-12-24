"use client";

import { useId } from "react";
import { useFormState } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { Dialog } from "../../../../components/dialog";
import { useMoneyLabel } from "../../../../hooks/use-price-label";
import type { Purchase } from "../../../../types/api/purchases";
import { useRefundSubmit } from "../hooks/use-refund-submit";

export function RefundDialog({
  purchase,
  onClose,
}: {
  purchase: Purchase;
  onClose: () => void;
}) {
  const t = useTranslations("purchases");
  const tCommon = useTranslations("common");
  const money = useMoneyLabel();
  const { form, onSubmit } = useRefundSubmit({
    purchaseId: purchase.id,
    onSent: onClose,
  });
  const { isSubmitting } = useFormState({ control: form.control });
  const formId = useId();

  return (
    <Dialog
      title={t("requestRefund")}
      description={`${purchase.course_title} · ${money(purchase.price_cents)}`}
      size="lg"
      isOpen
      isPending={isSubmitting}
      onClose={onClose}
    >
      <Modal.Body className="text-foreground">
        <Form
          id={formId}
          methods={form}
          onSubmit={onSubmit}
          className="flex flex-col gap-4 pt-2"
        >
          <RHFInput name="reason" label={t("why")} multiline rows={4} />
          <div className="bg-default rounded-xl p-3 text-sm">
            <p className="font-semibold">{t("ifApproved")}</p>
            <p className="text-muted">{t("loseAccess")}</p>
          </div>
        </Form>
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        <Button variant="tertiary" isDisabled={isSubmitting} onPress={onClose}>
          {tCommon("cancel")}
        </Button>
        <Button type="submit" form={formId} isPending={isSubmitting}>
          {t("sendRequest")}
        </Button>
      </Modal.Footer>
    </Dialog>
  );
}
