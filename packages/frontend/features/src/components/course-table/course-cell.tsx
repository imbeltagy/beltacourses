import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ManagedCourse } from "../../types/api/courses";

export function CourseCell({ course }: { course: ManagedCourse }) {
  const t = useTranslations("courses.table");

  return (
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
  );
}
