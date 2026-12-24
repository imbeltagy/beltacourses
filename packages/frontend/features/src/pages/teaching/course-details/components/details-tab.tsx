"use client";

import { useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetIntroVideo } from "../../../../api/hooks/courses/get-intro-video-hook";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import type { CourseDetails } from "../../../../types/api/courses";
import { DeleteCourseButton } from "./delete-course-button";
import { EditCourseForm } from "./edit-course-form";

export function DetailsTab({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses");
  const format = useFormatter();
  const [isEditing, setIsEditing] = useState(false);
  const { mutateAsync: getIntroVideo } = useGetIntroVideo(course.id);
  const can = (permission: CourseDetails["permissions"][number]) =>
    course.permissions.includes(permission);

  if (isEditing) {
    return (
      <EditCourseForm course={course} onClose={() => setIsEditing(false)} />
    );
  }

  const price =
    course.price_cents === null
      ? t("table.notSet")
      : course.price_cents === 0
        ? t("table.free")
        : format.number(course.price_cents / 100, {
            style: "currency",
            currency: "USD",
          });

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
            <DetailField
              label={t("table.owner")}
              value={
                course.academy
                  ? (course.academy.name ?? t("table.deletedAcademy"))
                  : t("table.ownCourse")
              }
            />
            {course.author && (
              <DetailField
                label={t("table.teacher")}
                value={course.author.name ?? t("table.deletedUser")}
              />
            )}
            <DetailField label={t("table.price")} value={price} />
          </div>
        </dl>
      </DetailsCard>

      {course.introduction && (
        <DetailsCard title={t("details.introduction")}>
          <MarkdownView>{course.introduction}</MarkdownView>
        </DetailsCard>
      )}
      {course.intro_video_id && can("courses:read_content") && (
        <DetailsCard title={t("details.introVideo")}>
          <VideoPlayer
            key={course.intro_video_id}
            getSource={getIntroVideo}
            title={t("details.introVideo")}
            className="rounded-xl"
          />
        </DetailsCard>
      )}

      {can("courses:delete") && <DeleteCourseButton course={course} />}
    </div>
  );
}
