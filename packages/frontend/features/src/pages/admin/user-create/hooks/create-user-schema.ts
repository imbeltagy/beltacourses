import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { ASSIGNABLE_ROLES } from "../../../../types/api/users";
import { buildProfileFields } from "../../../../utils/profile-form";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildCreateUserSchema = (t: T) =>
  yup.object().shape({
    ...buildProfileFields(t),
    email: yup.string().email(t("invalidEmail")).required(t("emailRequired")),
    role: yup.string().oneOf(ASSIGNABLE_ROLES).required(t("roleRequired")),
  });

export type CreateUserInputs = yup.InferType<
  ReturnType<typeof buildCreateUserSchema>
>;
