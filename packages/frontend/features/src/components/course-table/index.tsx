"use client";

import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { buttonVariants, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { Course } from "../../types/api/courses";
import { CourseStatusBadge } from "../course-status";

export function CoursesTable({
  courses,
  label,
  second,
  isPriceHidden,
}: {
  courses: Course[];
  label: string;
  /** A column beside the title: who the course belongs to, or who writes it. */
  second: { title: string; render: (course: Course) => string };
  /** The academy sets the price of this course, not the caller. */
  isPriceHidden?: (course: Course) => boolean;
}) {
  const t = useTranslations("courses.table");
  const format = useFormatter();

  function priceOf(course: Course) {
    if (course.price_cents === null) {
      return isPriceHidden?.(course) ? t("setByAcademy") : t("notSet");
    }
    if (course.price_cents === 0) return t("free");

    return format.number(course.price_cents / 100, {
      style: "currency",
      currency: "USD",
    });
  }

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
                    <span className="min-w-40 font-medium wrap-anywhere">
                      {course.title}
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
                <Table.Cell className="text-end">
                  <Link
                    href={`/teaching/${course.id}`}
                    aria-label={t("editNamed", { title: course.title })}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    {t("edit")}
                  </Link>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
