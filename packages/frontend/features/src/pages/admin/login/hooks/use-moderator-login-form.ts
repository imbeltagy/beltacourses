"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import * as yup from "yup";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { localizeError } from "../../../../utils/localize-error";
import { useLoginModerator } from "../../../../api/hooks/auth/login-moderator-hook";

type T = ReturnType<typeof useTranslations<"validation">>;

const buildSchema = (t: T) =>
  yup.object().shape({
    email: yup.string().email(t("invalidEmail")).required(t("emailRequired")),
    password: yup.string().required(t("passwordRequired")),
  });

export type ModeratorLoginInputs = yup.InferType<
  ReturnType<typeof buildSchema>
>;

export function useModeratorLoginForm({
  redirectTo = "/",
}: {
  redirectTo: string | undefined;
}) {
  const router = useRouter();
  const { mutateAsync: loginModerator } = useLoginModerator();
  const t = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const form = useForm<ModeratorLoginInputs>({
    resolver: yupResolver(buildSchema(t)),
  });

  const submit: SubmitHandler<ModeratorLoginInputs> = async (data) => {
    const result = await loginModerator(data);

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "login"),
      });
      return;
    }

    toast.success(tActions("welcomeBack"));

    router.replace(redirectTo);
    router.refresh();
  };

  return { form, onSubmit: form.handleSubmit(submit) };
}
