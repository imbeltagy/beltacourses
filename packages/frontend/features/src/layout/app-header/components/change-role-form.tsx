"use client";

import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFDatePicker } from "@repo/frontend/components/form/rhf-date-picker";
import { RHFFileInput } from "@repo/frontend/components/form/rhf-file-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFRadioGroup } from "@repo/frontend/components/form/rhf-radio-group";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import { useGenderOptions } from "../../../hooks/use-gender-options";
import { REGISTERABLE_ROLES } from "../../../types/api/auth";
import type { ChangeRoleInputs } from "../hooks/change-role-schema";

export function ChangeRoleForm({
  form,
  isHidden,
  onSubmit,
  onCancel,
}: {
  form: UseFormReturn<ChangeRoleInputs>;
  isHidden: boolean;
  onSubmit: React.ComponentProps<"form">["onSubmit"];
  onCancel: () => void;
}) {
  const t = useTranslations("changeRole");
  const tCommon = useTranslations("common");
  const tProfile = useTranslations("profile");
  const tRoles = useTranslations("roles");
  const genderOptions = useGenderOptions();
  const formId = useId();

  return (
    <>
      <Modal.Body hidden={isHidden} className="text-foreground">
        <Form
          id={formId}
          methods={form}
          onSubmit={onSubmit}
          className="flex flex-col gap-4 pt-2"
        >
          <RHFRadioGroup
            name="role"
            label={t("accountType")}
            options={REGISTERABLE_ROLES.map((value) => ({
              value,
              label: tRoles(value),
            }))}
          />
          <RHFInput name="name" label={tCommon("fullName")} type="text" />
          <RHFFileInput
            name="avatar"
            label={tProfile("avatar")}
            accept="image/*"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <RHFSelect
              name="gender"
              label={tProfile("gender")}
              options={genderOptions}
            />
            <RHFDatePicker
              name="date_of_birth"
              label={tProfile("dateOfBirth")}
              maxDate={new Date().toISOString().slice(0, 10)}
            />
          </div>
          <RHFInput name="bio" label={tCommon("bio")} multiline rows={4} />
        </Form>
      </Modal.Body>

      {!isHidden && (
        <Modal.Footer>
          <Button variant="tertiary" onPress={onCancel}>
            {tCommon("cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {tCommon("continue")}
          </Button>
        </Modal.Footer>
      )}
    </>
  );
}
