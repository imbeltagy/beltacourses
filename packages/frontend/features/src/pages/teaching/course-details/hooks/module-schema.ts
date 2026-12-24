import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../../../../configs/courses";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildModuleSchema = (t: T) =>
  yup.object({
    title: yup
      .string()
      .trim()
      .max(TITLE_MAX_LENGTH, t("titleMax", { max: TITLE_MAX_LENGTH }))
      .required(t("titleRequired")),
    description: yup
      .string()
      .trim()
      .max(
        DESCRIPTION_MAX_LENGTH,
        t("descriptionMax", { max: DESCRIPTION_MAX_LENGTH }),
      )
      .default(""),
  });

export type ModuleInputs = yup.InferType<ReturnType<typeof buildModuleSchema>>;
