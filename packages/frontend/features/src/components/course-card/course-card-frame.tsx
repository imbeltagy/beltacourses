import Image from "next/image";
import { Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { Course } from "../../types/api/courses";

/** The whole card opens its course. Buttons in `children` keep their own press. */
export function CourseCardFrame({
  course,
  href,
  subtitle,
  children,
}: {
  course: Pick<Course, "title" | "thumbnail">;
  href: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="hover:border-primary h-full gap-0 overflow-hidden rounded-2xl border p-0 shadow-none transition-colors">
      <Image
        unoptimized
        width={384}
        height={216}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="text-[1.0625rem] font-semibold wrap-anywhere">
          <Link
            href={href}
            className="focus-visible:after:ring-focus outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset"
          >
            {course.title}
          </Link>
        </h3>
        <p className="text-muted text-sm wrap-anywhere">{subtitle}</p>
        {children}
      </div>
    </Card>
  );
}
