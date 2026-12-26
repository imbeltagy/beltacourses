"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Layers, Plus } from "lucide-react";
import { Button, toast } from "@repo/frontend/ui";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { useDeleteModule } from "../../../../api/hooks/courses/delete-module-hook";
import { useReorderCourse } from "../../../../api/hooks/courses/reorder-course-hook";
import { ConfirmDialog } from "../../../../components/confirm-dialog";
import {
  isOnGuardEntry,
  pushGuardEntry,
  releaseGuardEntry,
} from "../../../../components/unsaved-changes/history-guard";
import { useQueryState } from "../../../../hooks/use-query-state";
import type {
  CourseDetails,
  OutlineModule,
} from "../../../../types/api/courses";
import { localizeError } from "../../../../utils/localize-error";
import { NEW_LECTURE, type CourseQuery } from "../constants";
import { LecturePanel } from "./lecture-panel";
import { ModuleDialog } from "./module-dialog";
import { Outline } from "./outline";

export function Curriculum({
  course,
  query,
}: {
  course: CourseDetails;
  query: CourseQuery;
}) {
  const t = useTranslations("courses.curriculum");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const { setQuery } = useQueryState();
  const [edited, setEdited] = useState<OutlineModule | "new">();
  const [deleted, setDeleted] = useState<OutlineModule>();
  const deleteModule = useDeleteModule(course.id);
  const { move } = useReorderCourse(course.id, (error) =>
    toast.danger(localizeError(tErrors, error, "reorderCourse")),
  );
  const canEdit = course.permissions.includes("courses:update");
  const { modules } = course;

  const lectureIds = modules.flatMap(({ lectures }) =>
    lectures.map((lecture) => lecture.id),
  );
  const newLectureModule =
    canEdit && query.lecture === NEW_LECTURE
      ? modules.find(({ id }) => id === query.module)?.id
      : undefined;
  const isKnown = !!query.lecture && lectureIds.includes(query.lecture);
  const selected = newLectureModule
    ? NEW_LECTURE
    : isKnown
      ? query.lecture
      : undefined;
  // Without a lecture in the URL, or with one that is gone, the first one is opened.
  const fallback = selected ? undefined : lectureIds[0];

  useEffect(() => {
    if (fallback) setQuery({ lecture: fallback, module: undefined });
  }, [fallback, setQuery]);

  const open = (lecture: string, module?: string) =>
    guardLeave(() => setQuery({ lecture, module }));

  async function removeModule(moduleId: string) {
    const result = await deleteModule.mutateAsync(moduleId);
    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "deleteModule"));
    }
    setDeleted(undefined);
    return result.success;
  }

  function confirmDelete({ id, lectures }: OutlineModule) {
    const holdsOpenLecture =
      newLectureModule === id ||
      lectures.some((lecture) => lecture.id === selected);
    if (!holdsOpenLecture) return void removeModule(id);

    // The editor goes with the module, so its guard entry has to go first.
    const wasGuarded = isOnGuardEntry();
    releaseGuardEntry(async () => {
      if (!(await removeModule(id)) && wasGuarded) pushGuardEntry();
    });
  }

  return (
    <>
      {modules.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
          <Layers aria-hidden className="text-muted size-7" />
          <h2 className="text-lg font-semibold">{t("emptyTitle")}</h2>
          <p className="text-muted text-sm">
            {canEdit ? t("emptyBody") : t("emptyReadOnly")}
          </p>
          {canEdit && (
            <Button onPress={() => setEdited("new")}>
              <Plus aria-hidden />
              {t("addModule")}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="bg-card rounded-2xl border p-3">
            <Outline
              modules={modules}
              selected={selected}
              newLectureModule={newLectureModule}
              canEdit={canEdit}
              onSelect={(lecture) => lecture !== selected && open(lecture)}
              onAddLecture={(module) => open(NEW_LECTURE, module)}
              onEditModule={setEdited}
              onDeleteModule={setDeleted}
              onMove={(change) => void move(change)}
            />
            {canEdit && (
              <Button
                variant="outline"
                className="mt-3 w-full"
                onPress={() => setEdited("new")}
              >
                <Plus aria-hidden />
                {t("addModule")}
              </Button>
            )}
          </div>

          {selected ? (
            <LecturePanel
              key={`${selected}:${newLectureModule ?? ""}`}
              course={course}
              lectureId={selected === NEW_LECTURE ? undefined : selected}
              moduleId={newLectureModule}
            />
          ) : (
            <p className="text-muted rounded-2xl border p-10 text-center text-sm">
              {canEdit ? t("noLecture") : t("emptyReadOnly")}
            </p>
          )}
        </div>
      )}

      {edited && (
        <ModuleDialog
          courseId={course.id}
          module={edited === "new" ? undefined : edited}
          onClose={() => setEdited(undefined)}
        />
      )}
      {deleted && (
        <ConfirmDialog
          title={t("deleteModuleTitle", { title: deleted.title })}
          description={t("deleteModuleBody", {
            count: deleted.lectures.length,
          })}
          confirmLabel={tCommon("confirmDelete")}
          isOpen
          isPending={deleteModule.isPending}
          onClose={() => setDeleted(undefined)}
          onConfirm={() => confirmDelete(deleted)}
        />
      )}
    </>
  );
}
