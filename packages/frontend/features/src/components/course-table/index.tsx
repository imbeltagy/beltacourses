"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { usePriceLabel } from "../../hooks/use-price-label";
import type { ManagedCourse } from "../../types/api/courses";
import { withQuery } from "../../utils/with-query";
import { CourseStatusBadge } from "../course-status";
import { CourseRowMenu } from "./course-row-menu";

export function CoursesTable({
  courses,
  label,
  second,
}: {
  courses: ManagedCourse[];
  label: string;
  /** A column beside the title: who the course belongs to, or who writes it. */
  second: { title: string; render: (course: ManagedCourse) => string };
}) {
  const t = useTranslations("courses.table");

  const priceLabel = usePriceLabel();
  // Without the permission the academy sets the price.
  const priceOf = ({ price_cents, permissions }: ManagedCourse) =>
    price_cents === null && !permissions.includes("courses:set_price")
      ? t("setByAcademy")
      : priceLabel(price_cents);

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={label}>
          <Table.Header>
            <Table.Column id="course" isRowHeader>
              {t("course")}
            </Table.Column>
            <Table.Column id="second">{second.title}</Table.Column>
            <Table.Column id="status">{t("status")}</Table.Column>
            <Table.Column id="price">{t("price")}</Table.Column>
            <Table.Column id="actions">
              <span className="sr-only">{t("actions")}</span>
            </Table.Column>
          </Table.Header>
          <Table.Body>
            {courses.map((course) => (
              <Table.Row key={course.id} id={course.id}>
                <Table.Cell>
                  <div className="flex items-center gap-3">
                    <Image
                      unoptimized
                      width={64}
                      height={40}
                      src={course.thumbnail.url}
                      alt=""
                      className="h-10 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <span className="min-w-40 wrap-anywhere">
                      <span className="block font-medium">{course.title}</span>
                      <span className="text-muted block text-xs">
                        {t("lectureCount", { count: course.lecture_count })}
                      </span>
                    </span>
                  </div>
                </Table.Cell>
                <Table.Cell className="text-muted">
                  {second.render(course)}
                </Table.Cell>
                <Table.Cell>
                  <CourseStatusBadge status={course.status} />
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap">
                  {priceOf(course)}
                </Table.Cell>
                <Table.Cell>
                  <div className="flex items-center justify-end gap-2">
                    <CourseLink course={course} />
                    <CourseRowMenu course={course} />
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

/** The next step of a course: a draft that the caller may publish goes to that tab. */
function CourseLink({ course }: { course: ManagedCourse }) {
  const t = useTranslations("courses.table");
  const toPublish =
    course.status === "draft" && course.permissions.includes("courses:publish");
  const page = `/teaching/${course.id}`;
  const action = toPublish ? "priceAndPublish" : "edit";

  return (
    <Link
      href={toPublish ? withQuery(page, { tab: "publish" }) : page}
      aria-label={t(`${action}Named`, { title: course.title })}
      className={buttonVariants({
        variant: "outline",
        size: "sm",
        className: "whitespace-nowrap",
      })}
    >
      {t(action)}
    </Link>
  );
}
