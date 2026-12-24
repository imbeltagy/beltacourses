"use client";

import { useTranslations } from "next-intl";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import { PageWrapper } from "../../../../components/page-wrapper";
import { TeachingAccess } from "../../../../components/teaching-access";
import { CreateCourseForm } from "./create-course-form";

export function CreateCourseContent({ academyId }: { academyId?: string }) {
  const t = useTranslations("courses.create");

  return (
    <PageWrapper
      className={NARROW_PAGE_WIDTH}
      title={t("title")}
      description={t("description")}
    >
      <TeachingAccess>
        <WhenLoaded academyId={academyId} />
      </TeachingAccess>
    </PageWrapper>
  );
}

/** The form takes its owner from the user, so it waits for them. */
function WhenLoaded({ academyId }: { academyId?: string }) {
  const { data: user } = useGetCurrentUser();

  return user ? <CreateCourseForm user={user} academyId={academyId} /> : null;
}
