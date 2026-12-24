"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { Skeleton } from "@repo/frontend/ui";
import { useGetCurrentUser } from "../../api/hooks/users/get-current-user-hook";
import { canWriteCourses } from "../../utils/can-write-courses";
import { AuthCard } from "../auth-card";
import { GoHomeLink } from "../go-home-link";
import { IconBox } from "../icon-box";
import { RequireConfirmedEmail } from "../require-confirmed-email";

/** Shows its children to a confirmed person who writes courses. */
export function TeachingAccess({ children }: { children: React.ReactNode }) {
  return (
    <RequireConfirmedEmail area="teaching">
      <WriterOnly>{children}</WriterOnly>
    </RequireConfirmedEmail>
  );
}

function WriterOnly({ children }: { children: React.ReactNode }) {
  const t = useTranslations("courses.notTeaching");
  const { data: user, isPending } = useGetCurrentUser();

  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (user && !canWriteCourses(user)) {
    return (
      <div className="flex justify-center py-6">
        <AuthCard
          icon={
            <IconBox>
              <BookOpen className="text-primary size-6" />
            </IconBox>
          }
          title={t("title")}
          subtitle={t("subtitle")}
        >
          <GoHomeLink />
        </AuthCard>
      </div>
    );
  }

  return children;
}
