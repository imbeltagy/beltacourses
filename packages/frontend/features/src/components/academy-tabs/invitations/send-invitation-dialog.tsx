"use client";

import { useId } from "react";
import { useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import type {
  AcademyInvitation,
  InvitableRole,
} from "../../../types/api/academies";
import { Dialog } from "../../dialog";
import { useSendInvitationSubmit } from "./use-send-invitation-submit";

export function SendInvitationDialog({
  academyId,
  invitableRoles,
  previous,
  canSetShare,
  onClose,
}: {
  academyId: string;
  invitableRoles: readonly InvitableRole[];
  /** Fills the form with the email and role of an earlier invitation. */
  previous?: AcademyInvitation;
  canSetShare: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("academies.invitations");
  const tCommon = useTranslations("common");
  const tRoles = useTranslations("academies.roles");
  const { form, onSubmit, isPending } = useSendInvitationSubmit({
    academyId,
    invitableRoles,
    previous,
    canSetShare,
    onSent: onClose,
  });
  const role = useWatch({ control: form.control, name: "role" });
  const formId = useId();

  return (
    <Dialog
      title={t("send")}
      description={t("sendDescription")}
      isOpen
      isPending={isPending}
      onClose={onClose}
    >
      <Modal.Body className="text-foreground">
        <Form
          id={formId}
          methods={form}
          onSubmit={onSubmit}
          className="flex flex-col gap-4 pt-2"
        >
          <RHFInput name="email" label={tCommon("email")} type="email" />
          <RHFSelect
            name="role"
            label={t("columns.role")}
            placeholder={t("rolePlaceholder")}
            options={invitableRoles.map((value) => ({
              value,
              label: tRoles(value),
            }))}
          />
          {canSetShare && role === "teacher" && (
            <RHFInput
              name="share"
              label={t("share")}
              helperText={t("shareHint")}
              inputMode="numeric"
              dir="ltr"
            />
          )}
        </Form>
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        <Button variant="tertiary" isDisabled={isPending} onPress={onClose}>
          {tCommon("cancel")}
        </Button>
        <Button type="submit" form={formId} isPending={isPending}>
          {t("send")}
        </Button>
      </Modal.Footer>
    </Dialog>
  );
}
