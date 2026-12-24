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
    // Only a teacher has a share, and only then the field is shown.
    share: yup
      .string()
      .default("")
      .when("role", ([role], share) =>
        role === "teacher"
          ? share.test("percent", t("percentInvalid"), (value) =>
              value ? isValidPercent(value) : true,
            )
          : share,
      ),
  });

export type SendInvitationInputs = yup.InferType<
  ReturnType<typeof buildSendInvitationSchema>
>;
