"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { CourseIntroduction } from "../../../../components/course-introduction";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { useOwnerLabel } from "../../../../hooks/use-owner-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CourseDetails } from "../../../../types/api/courses";
import { DeleteCourseButton } from "../../../../components/delete-course-button";
import { EditCourseForm } from "./edit-course-form";

export function DetailsTab({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses");
  const priceLabel = usePriceLabel();
  const ownerLabel = useOwnerLabel();
  const [isEditing, setIsEditing] = useState(false);
  const can = (permission: CourseDetails["permissions"][number]) =>
    course.permissions.includes(permission);

  if (isEditing) {
    return (
      <EditCourseForm course={course} onClose={() => setIsEditing(false)} />
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {can("courses:update") && (
        <div className="flex justify-end">
          <Button variant="outline" onPress={() => setIsEditing(true)}>
            <Pencil aria-hidden="true" />
            {t("details.edit")}
          </Button>
        </div>
      )}

      <DetailsCard>
        <Image
          unoptimized
          width={384}
          height={216}
          src={course.thumbnail.url}
          alt=""
          className="mb-4 aspect-video w-full max-w-sm rounded-xl object-cover"
        />
        <dl className="flex flex-col gap-4">
          <DetailField
            label={t("form.description")}
            value={course.description}
          />
          <div className="flex flex-wrap gap-x-12 gap-y-4">
            <DetailField label={t("table.owner")} value={ownerLabel(course)} />
            {course.author && (
              <DetailField
                label={t("table.teacher")}
                value={course.author.name ?? t("table.deletedUser")}
              />
            )}
            <DetailField
              label={t("table.price")}
              value={priceLabel(course.price_cents)}
            />
          </div>
        </dl>
      </DetailsCard>

      <CourseIntroduction course={course} />

      {can("courses:delete") && (
        <DeleteCourseButton course={course} returnTo="/teaching" />
      )}
    </div>
  );
}
