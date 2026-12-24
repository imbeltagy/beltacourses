"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSetCoursePrice } from "../../../../api/hooks/courses/set-course-price-hook";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type { CourseDetails } from "../../../../types/api/courses";
import { localizeError } from "../../../../utils/localize-error";
import { centsToInput, inputToCents } from "../../../../utils/price";
import type { PriceInputs } from "./price-schema";
import { usePriceForm } from "./use-price-form";

export function usePriceSubmit(course: CourseDetails) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: setPrice } = useSetCoursePrice(course.id);
  const form = usePriceForm(course.price_cents);

  const submit: SubmitHandler<PriceInputs> = async ({ price }) => {
    const cents = inputToCents(price);
    const result = await setPrice(cents);

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateCourse"),
      });
      return;
    }

    toast.success(tActions("priceSaved"));
    form.reset({ price: centsToInput(cents) });
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
