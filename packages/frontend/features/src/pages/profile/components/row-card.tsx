import Image from "next/image";
import { Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { Course } from "../../../types/api/courses";

export function RowCard({
  course,
  href,
  subtitle,
  children,
}: {
  course: Pick<Course, "title" | "thumbnail">;
  href: string;
  subtitle: string;
  /** The last line: a price, a status or the progress. */
  children: React.ReactNode;
}) {
  return (
    <Card className="h-full gap-0 overflow-hidden rounded-2xl border p-0 shadow-none">
      <Image
        unoptimized
        width={384}
        height={216}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-semibold wrap-anywhere">
          <Link href={href} className="hover:text-accent">
            {course.title}
          </Link>
        </h3>
        <p className="text-muted text-xs wrap-anywhere">{subtitle}</p>
        <div className="mt-auto pt-2 text-sm">{children}</div>
      </div>
    </Card>
  );
}
