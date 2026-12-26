import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { NAME_LENGTH } from "../../../../configs/name";
import { PASSWORD_LENGTH } from "../../../../configs/password";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildAccountSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .required(t("nameRequired"))
      .min(NAME_LENGTH.min, t("nameMin", NAME_LENGTH))
      .max(NAME_LENGTH.max, t("nameMax", NAME_LENGTH)),
    email: yup.string().required(t("emailRequired")).email(t("invalidEmail")),
    password: yup
      .string()
      .required(t("passwordRequired"))
      .min(PASSWORD_LENGTH.min, t("passwordMin", PASSWORD_LENGTH))
      .max(PASSWORD_LENGTH.max, t("passwordMax", PASSWORD_LENGTH)),
    avatar: yup.mixed<File>().nullable().default(null),
  });

export type AccountInputs = yup.InferType<
  ReturnType<typeof buildAccountSchema>
>;
