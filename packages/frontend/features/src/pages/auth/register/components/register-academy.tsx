"use client";

import { useTranslations } from "next-intl";
import { RHFImageInput } from "@repo/frontend/components/form/rhf-image-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { Link } from "@repo/frontend/i18n/navigation";
import { AuthForm } from "../../../../components/auth-form";
import { withQuery } from "../../../../utils/with-query";
import { useBackToRoleChoice } from "../hooks/use-back-to-role-choice";
import { useRegisterAcademySubmit } from "../hooks/use-register-academy-submit";
import { AccountFields } from "./account-fields";
import { RegisterCard } from "./register-card";

export function RegisterAcademy({
  redirectTo,
}: {
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.register");
  const tCommon = useTranslations("common");
  const tForm = useTranslations("academies.form");
  const { step, backToAccount, isEmailUsed, account, academy } =
    useRegisterAcademySubmit({ redirectTo });
  const backToRoleChoice = useBackToRoleChoice(redirectTo);

  // Both steps stay mounted, so a step can take the focus as soon as it shows.
  return (
    <>
      <div hidden={step !== "account"}>
        <RegisterCard
          title={t("title")}
          subtitle={t("academy.accountSubtitle")}
          redirectTo={redirectTo}
          onBack={backToRoleChoice}
        >
          <AuthForm {...account} submitLabel={tCommon("continue")}>
            <AccountFields
              emailNote={
                isEmailUsed && (
                  <Link
                    href={withQuery("/login", { redirect_to: redirectTo })}
                    className="text-primary self-start ps-2 text-sm font-medium hover:underline"
                  >
                    {t("academy.logIn")}
                  </Link>
                )
              }
            />
          </AuthForm>
        </RegisterCard>
      </div>

      <div hidden={step !== "academy"}>
        <RegisterCard
          title={t("academy.detailsTitle")}
          subtitle={t("academy.detailsSubtitle")}
          redirectTo={redirectTo}
          onBack={backToAccount}
        >
          <AuthForm {...academy} submitLabel={t("academy.submit")}>
            <RHFImageInput name="academy_logo" label={tForm("logo")} />
            <RHFInput name="academy_name" label={tForm("name")} type="text" />
            <RHFInput
              name="academy_description"
              label={tForm("description")}
              multiline
              rows={4}
            />
          </AuthForm>
        </RegisterCard>
      </div>
    </>
  );
}
