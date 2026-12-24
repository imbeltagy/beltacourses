"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { useCreateModule } from "../../../../api/hooks/courses/create-module-hook";
import { useUpdateModule } from "../../../../api/hooks/courses/update-module-hook";
import type { CourseModule } from "../../../../types/api/courses";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import type { ModuleInputs } from "./module-schema";
import { useModuleForm } from "./use-module-form";

/** Without a module it adds one. */
export function useModuleSubmit({
  courseId,
  module,
  onSaved,
}: {
  courseId: string;
  module: CourseModule | undefined;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const { mutateAsync: createModule } = useCreateModule(courseId);
  const { mutateAsync: updateModule } = useUpdateModule(courseId);
  const form = useModuleForm(module);

  const submit: SubmitHandler<ModuleInputs> = async (input) => {
    const result = module
      ? await updateModule({ moduleId: module.id, input })
      : await createModule(input);

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "saveModule"),
      });
      return;
    }

    onSaved();
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
