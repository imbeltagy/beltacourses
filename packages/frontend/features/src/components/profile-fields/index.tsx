"use client";

import { useTranslations } from "next-intl";
import { RHFDatePicker } from "@repo/frontend/components/form/rhf-date-picker";
import { RHFFileInput } from "@repo/frontend/components/form/rhf-file-input";
import { FormInput } from "@repo/frontend/components/form/form-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import { useGenderOptions } from "../../hooks/use-gender-options";

/** The fields of an existing profile. Its form values come from `utils/profile-form`. */
export function ProfileFields({ email }: { email: string }) {
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");
  const genderOptions = useGenderOptions();

  return (
    <>
      <RHFInput name="name" label={tCommon("fullName")} type="text" />
      <FormInput
        label={tCommon("email")}
        type="email"
        value={email}
        disabled
        helperText={t("emailLocked")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <RHFSelect name="gender" label={t("gender")} options={genderOptions} />
        <RHFDatePicker
          name="date_of_birth"
          label={t("dateOfBirth")}
          maxDate={new Date().toISOString().slice(0, 10)}
        />
      </div>
      <RHFInput name="bio" label={tCommon("bio")} multiline rows={4} />
      <RHFFileInput
        name="avatar"
        label={t("avatar")}
        accept="image/*"
        helperText={t("avatarReplaceHint")}
      />
    </>
  );
}
