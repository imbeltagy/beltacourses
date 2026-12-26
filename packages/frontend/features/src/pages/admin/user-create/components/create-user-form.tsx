"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFDatePicker } from "@repo/frontend/components/form/rhf-date-picker";
import { RHFFileInput } from "@repo/frontend/components/form/rhf-file-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import { useGenderOptions } from "../../../../hooks/use-gender-options";
import { ASSIGNABLE_ROLES } from "../../../../types/api/users";
import { useCreateUserSubmit } from "../hooks/use-create-user-submit";

export function CreateUserForm() {
  const t = useTranslations("admin.users.form");
  const tCommon = useTranslations("common");
  const tProfile = useTranslations("profile");
  const tRoles = useTranslations("roles");
  const genderOptions = useGenderOptions();
  const { form, onSubmit, isPending } = useCreateUserSubmit();

  return (
    <Form
      onSubmit={onSubmit}
      methods={form}
      className="bg-card flex max-w-2xl flex-col gap-4 rounded-2xl border p-4 sm:p-6"
    >
      <RHFInput name="name" label={tCommon("fullName")} type="text" />
      <RHFInput name="email" label={tCommon("email")} type="email" />
      <RHFSelect
        name="role"
        label={t("role")}
        options={ASSIGNABLE_ROLES.map((value) => ({
          value,
          label: tRoles(value),
        }))}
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
      <RHFFileInput name="avatar" label={tProfile("avatar")} accept="image/*" />

      <div className="flex justify-end">
        <Button type="submit" isPending={isPending}>
          {t("create")}
        </Button>
      </div>
    </Form>
  );
}
