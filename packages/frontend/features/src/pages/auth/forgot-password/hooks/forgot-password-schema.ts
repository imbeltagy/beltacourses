import type { useTranslations } from "next-intl";
import * as yup from "yup";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildForgotPasswordSchema = (t: T) =>
  yup.object().shape({
    email: yup.string().email(t("invalidEmail")).required(t("emailRequired")),
  });

export type ForgotPasswordInputs = yup.InferType<
  ReturnType<typeof buildForgotPasswordSchema>
>;
