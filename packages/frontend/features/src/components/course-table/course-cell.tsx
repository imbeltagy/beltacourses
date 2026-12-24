import Image from "next/image";
import type { FileLink } from "../../types/api/courses";

/** The course of a table row: its thumbnail, its title and one line below. */
export function CourseCell({
  thumbnail,
  title,
  subtitle,
}: {
  thumbnail: FileLink | null;
  title: string;
  subtitle: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      {thumbnail && (
        <Image
          unoptimized
          width={64}
          height={40}
          src={thumbnail.url}
          alt=""
          className="h-10 w-16 shrink-0 rounded-lg object-cover"
        />
      )}
      <span className="min-w-40 wrap-anywhere">
        <span className="block font-medium">{title}</span>
        <span className="text-muted block text-xs">{subtitle}</span>
      </span>
    </div>
  );
}
