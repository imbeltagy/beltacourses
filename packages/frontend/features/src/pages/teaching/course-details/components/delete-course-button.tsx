"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { DeleteCourseDialog } from "../../../../components/delete-course-dialog";
import type { CourseDetails } from "../../../../types/api/courses";

export function DeleteCourseButton({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses.delete");
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <div>
      <Button variant="danger-soft" onPress={() => setIsConfirming(true)}>
        <Trash2 aria-hidden="true" />
        {t("action")}
      </Button>
      {isConfirming && (
        <DeleteCourseDialog
          course={course}
          returnTo="/teaching"
          onClose={() => setIsConfirming(false)}
        />
      )}
    </div>
  );
}
