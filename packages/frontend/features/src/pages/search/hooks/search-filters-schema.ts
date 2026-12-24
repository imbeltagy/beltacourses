import type { useTranslations } from "next-intl";
import * as yup from "yup";
import { inputToCents, isValidPriceBound } from "../../../utils/price";
import { hasCourseFilter, type SearchType } from "../../../utils/search-query";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildSearchFiltersSchema = (t: T) => {
  const price = yup
    .string()
    .default("")
    .test("price", t("priceBoundInvalid"), (value) =>
      value ? isValidPriceBound(value) : true,
    );

  return yup.object({
    types: yup
      .array()
      .of(yup.string<SearchType>().required())
      .required()
      // A price or date filter picks courses by itself.
      .test(
        "types",
        t("typeRequired"),
        (value, { parent }) => hasCourseFilter(parent) || value.length > 0,
      ),
    price_from: price,
    price_to: price.test("range", t("priceRange"), (value, { parent }) =>
      value && parent.price_from && isValidPriceBound(value)
        ? inputToCents(value) >= inputToCents(parent.price_from)
        : true,
    ),
    from: yup.string().default(""),
    to: yup
      .string()
      .default("")
      .test("range", t("dateRange"), (value, { parent }) =>
        value && parent.from ? value >= parent.from : true,
      ),
  });
};

export type SearchFiltersInputs = {
  types: SearchType[];
  price_from: string;
  price_to: string;
  from: string;
  to: string;
};
