import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { NAME_LENGTH } from "../../../../configs/name";

const DESCRIPTION = { max: 1000 };

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildAcademySchema = (t: T) =>
  yup.object().shape({
    academy_name: yup
      .string()
      .required(t("nameRequired"))
      .min(NAME_LENGTH.min, t("nameMin", NAME_LENGTH))
      .max(NAME_LENGTH.max, t("nameMax", NAME_LENGTH)),
    academy_description: yup
      .string()
      .max(DESCRIPTION.max, t("descriptionMax", DESCRIPTION))
      .default(""),
    academy_logo: yup.mixed<File>().optional(),
  });

export type AcademyInputs = yup.InferType<
  ReturnType<typeof buildAcademySchema>
>;
