"use client";

import { useState } from "react";
import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { useCheckEmail } from "../../../../api/hooks/auth/check-email-hook";
import { useRegisterAcademy } from "../../../../api/hooks/auth/register-academy-hook";
import type { ApiErrorCode } from "../../../../types/api/errors";
import { localizeError } from "../../../../utils/localize-error";
import type { AcademyInputs } from "./academy-schema";
import type { AccountInputs } from "./account-schema";
import { useAcademyForm } from "./use-academy-form";
import { useAccountForm } from "./use-account-form";
import { useFinishRegistration } from "./use-finish-registration";

const EMAIL_ALREADY_EXISTS: ApiErrorCode = "EMAIL_ALREADY_EXISTS";
const EMAIL_USED = "emailUsed";

export function useRegisterAcademySubmit({
  redirectTo = "/",
}: {
  redirectTo: string | undefined;
}) {
  const [step, setStep] = useState<"account" | "academy">("account");
  const { mutateAsync: checkEmail } = useCheckEmail();
  const { mutateAsync: registerAcademy, data: lastResult } =
    useRegisterAcademy();
  const finishRegistration = useFinishRegistration();
  const t = useTranslations("auth.register.academy");
  const tErrors = useTranslations("errors");
  const accountForm = useAccountForm();
  const academyForm = useAcademyForm();
  // React Compiler keeps the first `accountForm.formState` it reads in this hook.
  const { errors, isSubmitting: isCheckingEmail } = useFormState({
    control: accountForm.control,
  });

  const submitAccount: SubmitHandler<AccountInputs> = async ({ email }) => {
    const result = await checkEmail({ email });

    if (result.success) {
      setStep("academy");
      academyForm.setFocus("academy_name");
    } else if (result.error === EMAIL_ALREADY_EXISTS) {
      showEmailUsed();
    } else {
      accountForm.setError("root", {
        message: localizeError(tErrors, result.error, "checkEmail"),
      });
    }
  };

  const submitAcademy: SubmitHandler<AcademyInputs> = async (academy) => {
    const result = await registerAcademy({
      ...accountForm.getValues(),
      ...academy,
      academy_description: academy.academy_description || undefined,
    });

    if (!result.success && result.error === EMAIL_ALREADY_EXISTS) {
      setStep("account");
      showEmailUsed();
      return;
    }

    finishRegistration(result, {
      destination: redirectTo,
      showError: (message) => academyForm.setError("root", { message }),
    });
  };

  function showEmailUsed() {
    accountForm.setError("root", {
      type: EMAIL_USED,
      message: t("emailUsed"),
    });
    accountForm.setFocus("email");
  }

  function backToAccount() {
    setStep("account");
    accountForm.setFocus("name");
  }

  return {
    step,
    backToAccount,
    isEmailUsed: errors.root?.type === EMAIL_USED,
    account: {
      form: accountForm,
      onSubmit: accountForm.handleSubmit(submitAccount),
      isPending: isCheckingEmail,
    },
    academy: {
      form: academyForm,
      onSubmit: academyForm.handleSubmit(submitAcademy),
      // Stays pending after success, until the next page loads.
      isPending:
        academyForm.formState.isSubmitting || lastResult?.success === true,
    },
  };
}
