import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { PASSWORD_LENGTH } from "../../../../configs/password";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildResetPasswordSchema = (t: T) =>
  yup.object().shape({
    new_password: yup
      .string()
      .required(t("passwordRequired"))
      .min(PASSWORD_LENGTH.min, t("passwordMin", PASSWORD_LENGTH))
      .max(PASSWORD_LENGTH.max, t("passwordMax", PASSWORD_LENGTH)),
    confirm_password: yup
      .string()
      .required(t("confirmPasswordRequired"))
      .oneOf([yup.ref("new_password")], t("passwordsMismatch")),
    logout_other_sessions: yup.boolean().required(),
  });

export const buildChangePasswordSchema = (t: T) =>
  buildResetPasswordSchema(t).shape({
    old_password: yup.string().required(t("oldPasswordRequired")),
  });

export type ResetPasswordInputs = yup.InferType<
  ReturnType<typeof buildResetPasswordSchema>
>;

export type ChangePasswordInputs = yup.InferType<
  ReturnType<typeof buildChangePasswordSchema>
>;
