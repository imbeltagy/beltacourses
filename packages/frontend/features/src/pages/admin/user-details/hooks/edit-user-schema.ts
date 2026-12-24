import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { buildProfileFields } from "../../../../utils/profile-form";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildEditUserSchema = (t: T) =>
  yup.object().shape({
    ...buildProfileFields(t),
    /** `""` for no group. */
    group_id: yup.string().default(""),
  });

export type EditUserInputs = yup.InferType<
  ReturnType<typeof buildEditUserSchema>
>;
