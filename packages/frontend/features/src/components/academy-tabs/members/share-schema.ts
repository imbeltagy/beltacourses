import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { isValidPercent } from "../../../utils/percent";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildShareSchema = (t: T) =>
  yup.object({
    share: yup
      .string()
      .required(t("percentInvalid"))
      .test("percent", t("percentInvalid"), (value) => isValidPercent(value)),
  });

export type ShareInputs = { share: string };
