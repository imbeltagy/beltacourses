import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { INVITABLE_ROLES } from "../../../types/api/academies";
import { isValidPercent } from "../../../utils/percent";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildSendInvitationSchema = (t: T) =>
  yup.object().shape({
    email: yup
      .string()
      .trim()
      .required(t("emailRequired"))
      .email(t("invalidEmail")),
    role: yup
      .string()
      .oneOf(["", ...INVITABLE_ROLES] as const)
      .required(t("roleRequired")),
    share: yup
      .string()
      .default("")
      .test("percent", t("percentInvalid"), (value) =>
        value ? isValidPercent(value) : true,
      ),
  });

export type SendInvitationInputs = yup.InferType<
  ReturnType<typeof buildSendInvitationSchema>
>;
