"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateCourse } from "../../../../api/hooks/courses/create-course-hook";
import { releaseGuardEntry } from "../../../../components/unsaved-changes/history-guard";
import { useIsMounted } from "../../../../hooks/use-is-mounted";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import { OWN_COURSE, type CreateCourseInputs } from "./create-course-schema";
import { useCreateCourseForm } from "./use-create-course-form";

export function useCreateCourseSubmit(owner: string) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const router = useRouter();
  const { mutateAsync: createCourse } = useCreateCourse();
  const form = useCreateCourseForm(owner);
  const isMounted = useIsMounted();

  const submit: SubmitHandler<CreateCourseInputs> = async ({
    owner,
    title,
    description,
    thumbnail,
    introduction,
    intro_video,
  }) => {
    // The schema requires it.
    if (!thumbnail) return;

    const result = await createCourse({
      title,
      description,
      thumbnail_id: thumbnail.id,
      introduction: introduction || undefined,
      intro_video_id: intro_video?.id,
      academy_id: owner === OWN_COURSE ? undefined : owner,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "createCourse"),
      });
      window.scrollTo({ top: 0 });
      return;
    }

    toast.success(tActions("courseCreated"));
    if (!isMounted()) return;

    releaseGuardEntry(() =>
      router.replace(`/teaching/${result.data.id}?tab=curriculum`),
    );
    // Keeps the button busy until the next page replaces this one.
    await new Promise(() => {});
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
