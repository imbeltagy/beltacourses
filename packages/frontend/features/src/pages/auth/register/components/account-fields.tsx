"use client";

import { useTranslations } from "next-intl";
import { RHFImageInput } from "@repo/frontend/components/form/rhf-image-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function AccountFields({
  emailNote,
  lockedEmailHint,
}: {
  /** Shown right below the email. */
  emailNote?: React.ReactNode;
  /** Why the email cannot be changed. Without it the email is editable. */
  lockedEmailHint?: string;
}) {
  const t = useTranslations("common");

  return (
    <>
      <RHFInput
        name="name"
        label={t("fullName")}
        type="text"
        autoComplete="name"
      />
      <div className="flex flex-col gap-2">
        <RHFInput
          name="email"
          label={t("email")}
          type="email"
          autoComplete="email"
          disabled={lockedEmailHint !== undefined}
          helperText={lockedEmailHint}
        />
        {emailNote}
      </div>
      <RHFInput
        name="password"
        label={t("password")}
        type="password"
        autoComplete="new-password"
      />
      <RHFImageInput name="avatar" label={t("avatarOptional")} />
    </>
  );
}
