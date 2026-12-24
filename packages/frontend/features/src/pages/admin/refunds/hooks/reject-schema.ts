import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { REFUND_REASON_MAX_LENGTH } from "../../../../configs/purchases";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildRejectSchema = (t: T) =>
  yup.object({
    reason: yup
      .string()
      .trim()
      .max(
        REFUND_REASON_MAX_LENGTH,
        t("textMax", { max: REFUND_REASON_MAX_LENGTH }),
      )
      .required(t("decisionReasonRequired")),
  });

export type RejectInputs = yup.InferType<ReturnType<typeof buildRejectSchema>>;
