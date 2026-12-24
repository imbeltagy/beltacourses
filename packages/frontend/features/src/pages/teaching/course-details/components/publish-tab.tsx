"use client";

import { useFormState } from "react-hook-form";
import type { CourseDetails } from "../../../../types/api/courses";
import { usePriceSubmit } from "../hooks/use-price-submit";
import { PriceCard } from "./price-card";
import { StatusCard } from "./status-card";

export function PublishTab({ course }: { course: CourseDetails }) {
  const price = usePriceSubmit(course);
  const { isDirty } = useFormState({ control: price.form.control });

  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <PriceCard course={course} price={price} />
      <StatusCard course={course} hasUnsavedPrice={isDirty} />
    </div>
  );
}
