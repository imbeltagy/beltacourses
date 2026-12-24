"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, Play } from "lucide-react";
import { StatusBadge } from "@repo/frontend/ui";
import type { CatalogueLecture } from "../../../../types/api/catalogue";
import { DemoLecture } from "./demo-lecture";

/** A demo lecture opens in place; the others need the course. */
export function LectureRow({ lecture }: { lecture: CatalogueLecture }) {
  const t = useTranslations("catalogue");
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const Icon = lecture.has_video ? Play : FileText;
  const label = (
    <>
      <Icon aria-hidden className="text-accent size-4 shrink-0" />
      <span className="min-w-0 flex-1 text-start wrap-anywhere">
        {lecture.title}
      </span>
      {lecture.is_demo && <StatusBadge>{t("freeDemo")}</StatusBadge>}
      <span className="text-muted text-xs">
        {lecture.has_video ? t("video") : t("text")}
      </span>
    </>
  );

  if (!lecture.is_demo) {
    return <li className="flex items-center gap-3 py-3 text-sm">{label}</li>;
  }

  return (
    <li className="text-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        className="hover:bg-default focus-visible:ring-focus/50 flex w-full cursor-pointer items-center gap-3 rounded-md py-3 outline-none focus-visible:ring-[3px]"
      >
        {label}
      </button>
      <div id={panelId}>{isOpen && <DemoLecture lectureId={lecture.id} />}</div>
    </li>
  );
}
