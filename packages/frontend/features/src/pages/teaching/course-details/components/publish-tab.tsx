"use client";

import type { CourseDetails } from "../../../../types/api/courses";
import { PriceCard } from "./price-card";
import { StatusCard } from "./status-card";

export function PublishTab({ course }: { course: CourseDetails }) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <PriceCard course={course} />
      <StatusCard course={course} />
    </div>
  );
}
