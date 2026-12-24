"use client";

import { useFormState, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { UnsavedChanges } from "../../../../components/unsaved-changes";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CourseDetails } from "../../../../types/api/courses";
import { inputToCents, isValidPrice } from "../../../../utils/price";
import type { usePriceSubmit } from "../hooks/use-price-submit";
import { PriceSplit } from "./price-split";

type PriceSubmit = ReturnType<typeof usePriceSubmit>;

export function PriceCard({
  course,
  price,
}: {
  course: CourseDetails;
  price: PriceSubmit;
}) {
  const t = useTranslations("courses.publish");
  const priceLabel = usePriceLabel();
  const canSetPrice =
    course.permissions.includes("courses:set_price") &&
    course.status !== "closed";

  return (
    <DetailsCard title={t("priceTitle")}>
      {canSetPrice ? (
        <PriceForm course={course} price={price} />
      ) : (
        <div className="flex flex-col gap-4">
          <dl>
            <DetailField
              label={t("price")}
              value={priceLabel(course.price_cents)}
            />
          </dl>
          {course.status !== "closed" && (
            <>
              <p className="text-muted">{t("academySetsPrice")}</p>
              <PriceSplit course={course} priceCents={course.price_cents} />
            </>
          )}
        </div>
      )}
    </DetailsCard>
  );
}

function PriceForm({
  course,
  price: { form, onSubmit },
}: {
  course: CourseDetails;
  price: PriceSubmit;
}) {
  const t = useTranslations("courses");
  const { isDirty, isSubmitting } = useFormState({ control: form.control });
  const typed = useWatch({ control: form.control, name: "price" });

  return (
    <Form methods={form} onSubmit={onSubmit} className="flex flex-col gap-4">
      <UnsavedChanges
        isDirty={isDirty}
        description={t("leave.body", { title: course.title })}
      />
      <RHFInput
        name="price"
        label={t("form.price")}
        helperText={t("form.priceHint")}
        inputMode="decimal"
        dir="ltr"
      />
      <PriceSplit
        course={course}
        priceCents={isValidPrice(typed) ? inputToCents(typed) : null}
      />
      <Button
        type="submit"
        className="self-start"
        isPending={isSubmitting}
        isDisabled={!isDirty}
      >
        {t("publish.savePrice")}
      </Button>
    </Form>
  );
}
