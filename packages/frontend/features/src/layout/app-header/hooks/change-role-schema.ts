import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { REGISTERABLE_ROLES } from "../../../types/api/auth";
import { buildProfileFields } from "../../../utils/profile-form";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildChangeRoleSchema = (t: T) =>
  yup.object().shape({
    ...buildProfileFields(t),
    role: yup
      .string()
      .oneOf(["", ...REGISTERABLE_ROLES] as const)
      .required(t("roleRequired")),
  });

export type ChangeRoleInputs = yup.InferType<
  ReturnType<typeof buildChangeRoleSchema>
>;
