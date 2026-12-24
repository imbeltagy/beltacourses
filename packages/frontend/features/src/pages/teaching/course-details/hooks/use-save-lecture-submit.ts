"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useCreateLecture } from "../../../../api/hooks/courses/create-lecture-hook";
import { useUpdateLecture } from "../../../../api/hooks/courses/update-lecture-hook";
import { releaseGuardEntry } from "../../../../components/unsaved-changes/history-guard";
import { useIsMounted } from "../../../../hooks/use-is-mounted";
import { useQueryState } from "../../../../hooks/use-query-state";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type { Lecture } from "../../../../types/api/courses";
import { localizeError } from "../../../../utils/localize-error";
import type { LectureInputs } from "./lecture-schema";
import { useLectureForm } from "./use-lecture-form";

export function useSaveLectureSubmit({
  courseId,
  moduleId,
  lecture,
  needsBody,
}: {
  courseId: string;
  moduleId: string;
  lecture: Lecture | undefined;
  needsBody: boolean;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { setQuery } = useQueryState();
  const { mutateAsync: createLecture } = useCreateLecture(courseId);
  const { mutateAsync: updateLecture } = useUpdateLecture(courseId);
  const form = useLectureForm(lecture, needsBody);
  const isMounted = useIsMounted();

  const submit: SubmitHandler<LectureInputs> = async (values) => {
    const typed = JSON.stringify(form.getValues());
    const { video, ...text } = values;
    const input = { ...text, video_id: video?.id ?? null };
    const result = lecture
      ? await updateLecture({ lectureId: lecture.id, input })
      : await createLecture({ moduleId, input });

    if (!result.success) {
      const message = localizeError(tErrors, result.error, "saveLecture");
      form.setError("root", { message });
      toast.danger(message);
      return;
    }

    toast.success(tActions("lectureSaved"));
    // Shows the trimmed values, unless more was typed while the request ran: that stays, and counts as unsaved.
    form.reset(values, {
      keepValues: JSON.stringify(form.getValues()) !== typed,
    });
    if (!lecture && isMounted()) {
      releaseGuardEntry(() =>
        setQuery({ lecture: result.data.id, module: undefined }),
      );
    }
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
