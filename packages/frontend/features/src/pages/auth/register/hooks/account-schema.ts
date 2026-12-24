import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { PASSWORD_LENGTH } from "../../../../configs/password";

const NAME = { min: 2, max: 100 };

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildAccountSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .required(t("nameRequired"))
      .min(NAME.min, t("nameMin", NAME))
      .max(NAME.max, t("nameMax", NAME)),
    email: yup.string().required(t("emailRequired")).email(t("invalidEmail")),
    password: yup
      .string()
      .required(t("passwordRequired"))
      .min(PASSWORD_LENGTH.min, t("passwordMin", PASSWORD_LENGTH))
      .max(PASSWORD_LENGTH.max, t("passwordMax", PASSWORD_LENGTH)),
  });

export type AccountInputs = yup.InferType<
  ReturnType<typeof buildAccountSchema>
>;
