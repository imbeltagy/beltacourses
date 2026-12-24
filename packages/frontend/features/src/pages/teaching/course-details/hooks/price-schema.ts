import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { isValidPrice } from "../../../../utils/price";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildPriceSchema = (t: T) =>
  yup.object({
    price: yup
      .string()
      .required(t("priceInvalid"))
      .test("price", t("priceInvalid"), (value) => isValidPrice(value)),
  });

export type PriceInputs = { price: string };
