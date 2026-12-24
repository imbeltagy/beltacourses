"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { searchPath } from "../../../../utils/search-query";

export function EmptyCourses({ title, body }: { title: string; body: string }) {
  const t = useTranslations("myCourses");

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
      <BookOpen aria-hidden className="text-muted size-7" />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-muted text-sm">{body}</p>
      <Link
        href={searchPath({ types: ["courses"] })}
        className={buttonVariants()}
      >
        {t("browse")}
      </Link>
    </div>
  );
}
