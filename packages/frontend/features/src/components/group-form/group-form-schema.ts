import type { useTranslations } from "next-intl";
import * as yup from "yup";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildGroupFormSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .min(2, t("nameMin", { min: 2 }))
      .max(100, t("nameMax", { max: 100 }))
      .required(t("nameRequired")),
    description: yup
      .string()
      .max(1000, t("descriptionMax", { max: 1000 }))
      .default(""),
    permissions: yup
      .array(yup.string().required())
      .min(1, t("permissionsRequired"))
      .required(t("permissionsRequired")),
  });

export type GroupFormInputs = yup.InferType<
  ReturnType<typeof buildGroupFormSchema>
>;
