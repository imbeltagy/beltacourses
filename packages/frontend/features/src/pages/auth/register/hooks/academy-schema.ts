import type { useTranslations } from "next-intl";
import * as yup from "yup";

const NAME = { min: 2, max: 100 };
const DESCRIPTION = { max: 1000 };

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildAcademySchema = (t: T) =>
  yup.object().shape({
    academy_name: yup
      .string()
      .required(t("nameRequired"))
      .min(NAME.min, t("nameMin", NAME))
      .max(NAME.max, t("nameMax", NAME)),
    academy_description: yup
      .string()
      .max(DESCRIPTION.max, t("descriptionMax", DESCRIPTION))
      .default(""),
    academy_logo: yup.mixed<File>().optional(),
  });

export type AcademyInputs = yup.InferType<
  ReturnType<typeof buildAcademySchema>
>;
