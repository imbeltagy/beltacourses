import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  buildCourseFields,
  type CourseFieldsInputs,
} from "../../../../components/course-form/course-form-schema";
import { isValidPrice } from "../../../../utils/price";

type T = ReturnType<typeof useTranslations<"validation">>;

/** A price that is already set cannot be taken away again. */
export const buildEditCourseSchema = (t: T, hasPrice: boolean) =>
  yup.object({
    ...buildCourseFields(t),
    price: yup
      .string()
      .default("")
      .test("price", t("priceInvalid"), (value) =>
        value ? isValidPrice(value) : !hasPrice,
      ),
  });

export type EditCourseInputs = CourseFieldsInputs & { price: string };
