import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { REFUND_REASON_MAX_LENGTH } from "../../../../configs/purchases";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildRefundSchema = (t: T) =>
  yup.object({
    reason: yup
      .string()
      .trim()
      .max(
        REFUND_REASON_MAX_LENGTH,
        t("reasonMax", { max: REFUND_REASON_MAX_LENGTH }),
      )
      .required(t("reasonRequired")),
  });

export type RefundInputs = yup.InferType<ReturnType<typeof buildRefundSchema>>;
