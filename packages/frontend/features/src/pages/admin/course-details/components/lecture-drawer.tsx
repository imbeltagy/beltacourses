"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetLecture } from "../../../../api/hooks/courses/get-lecture-hook";
import { DetailsDrawer } from "../../../../components/details-drawer";
import { LectureContent } from "../../../../components/lecture-content";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";

export function LectureDrawer({
  id,
  title,
  place,
  onClose,
}: {
  id: string;
  title: string;
  place: string;
  onClose: () => void;
}) {
  const tErrors = useTranslations("errors");
  const { data, error } = useGetLecture(id);
  const code = errorCode(error);

  return (
    <DetailsDrawer
      title={title}
      description={place}
      className="w-[640px]"
      onClose={onClose}
    >
      {code ? (
        <ErrorAlert message={localizeError(tErrors, code, "getLecture")} />
      ) : data ? (
        <LectureContent lecture={data} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </DetailsDrawer>
  );
}
