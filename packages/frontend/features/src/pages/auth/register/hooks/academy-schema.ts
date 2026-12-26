import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { ACADEMY_DESCRIPTION_LENGTH } from "../../../../configs/academy-description";
import { NAME_LENGTH } from "../../../../configs/name";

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
      .max(
        ACADEMY_DESCRIPTION_LENGTH.max,
        t("descriptionMax", ACADEMY_DESCRIPTION_LENGTH),
      )
      .default(""),
    academy_logo: yup.mixed<File>().nullable().default(null),
  });

export type AcademyInputs = yup.InferType<
  ReturnType<typeof buildAcademySchema>
>;
