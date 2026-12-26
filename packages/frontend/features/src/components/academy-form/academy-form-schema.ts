import type { useTranslations } from "next-intl";
import * as yup from "yup";
import type { SavedImage } from "@repo/frontend/components/form/image-input";
import { ACADEMY_DESCRIPTION_LENGTH } from "../../configs/academy-description";
import { NAME_LENGTH } from "../../configs/name";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildAcademyFormSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .required(t("nameRequired"))
      .min(NAME_LENGTH.min, t("nameMin", NAME_LENGTH))
      .max(NAME_LENGTH.max, t("nameMax", NAME_LENGTH)),
    description: yup
      .string()
      .max(
        ACADEMY_DESCRIPTION_LENGTH.max,
        t("descriptionMax", ACADEMY_DESCRIPTION_LENGTH),
      )
      .default(""),
    logo: yup.mixed<File | SavedImage>().nullable().default(null),
  });

export type AcademyFormInputs = yup.InferType<
  ReturnType<typeof buildAcademyFormSchema>
>;
