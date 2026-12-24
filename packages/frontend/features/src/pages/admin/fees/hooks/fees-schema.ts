import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { isValidPercent } from "../../../../utils/percent";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildFeesSchema = (t: T) => {
  const percent = yup
    .string()
    .required(t("percentInvalid"))
    .test("percent", t("percentInvalid"), (value) => isValidPercent(value));

  return yup.object({ teacher: percent, academy: percent });
};

export type FeesInputs = { teacher: string; academy: string };
