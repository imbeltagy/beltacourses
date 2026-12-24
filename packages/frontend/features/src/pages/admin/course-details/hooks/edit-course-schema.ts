import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  buildCourseFields,
  type CourseFieldsInputs,
} from "../../../../components/course-form/course-form-schema";
import { isValidPrice } from "../../../../utils/price";

type T = ReturnType<typeof useTranslations<"validation">>;

/** A draft without a price can be saved without one, but a price is never taken away. */
export const buildEditCourseSchema = (t: T, hasPrice: boolean) => {
  const { title, description, thumbnail } = buildCourseFields(t);

  return yup.object({
    title,
    description,
    thumbnail,
    price: yup
      .string()
      .default("")
      .test(
        "price",
        t("priceInvalid"),
        (value) => (value === "" && !hasPrice) || isValidPrice(value),
      ),
  });
};

export type EditCourseInputs = Pick<
  CourseFieldsInputs,
  "title" | "description" | "thumbnail"
> & { price: string };
