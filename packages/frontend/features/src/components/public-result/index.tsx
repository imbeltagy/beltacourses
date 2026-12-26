"use client";

import { useTranslations } from "next-intl";
import { SearchX } from "lucide-react";
import { Skeleton } from "@repo/frontend/ui";
import type { ApiErrorCode } from "../../types/api/errors";
import { errorCode } from "../../utils/action-error";
import { localizeError } from "../../utils/localize-error";
import { AuthCard } from "../auth-card";
import { GoHomeLink } from "../go-home-link";
import { CLIENT_PAGE } from "../../configs/page-width";
import { IconBox } from "../icon-box";
import { RequestFailed } from "../request-failed";

type Kind = "course" | "teacher" | "academy";

/** What the API answers for something that is not public, or for no id at all. */
const NOT_FOUND: ApiErrorCode[] = [
  "COURSE_NOT_FOUND",
  "USER_NOT_FOUND",
  "ACADEMY_NOT_FOUND",
  "BAD_REQUEST",
  // A closed course, for someone who does not own it.
  "FORBIDDEN",
];

/** The loading, missing and failed states of a public page. Each is a whole `main`, and so is what `children` returns. */
export function PublicResult<T>({
  kind,
  query: { data, error, errorUpdateCount, isFetching, refetch },
  children,
}: {
  kind: Kind;
  query: {
    data: T | undefined;
    error: Error | null;
    errorUpdateCount: number;
    isFetching: boolean;
    refetch: () => unknown;
  };
  children: (data: T) => React.ReactNode;
}) {
  const t = useTranslations("catalogue.failed");
  const tErrors = useTranslations("errors");
  const code = errorCode(error);

  if (code && NOT_FOUND.some((missing) => missing === code)) {
    return <NotPublic kind={kind} />;
  }
  if (data !== undefined) return children(data);
  // A retry clears the error, but not this count.
  if (errorUpdateCount === 0) {
    return (
      <main className={CLIENT_PAGE}>
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  return (
    <main className={`flex justify-center ${CLIENT_PAGE}`}>
      <RequestFailed
        title={t("title")}
        subtitle={t("subtitle")}
        message={code && localizeError(tErrors, code, "search")}
        retry={() => void refetch()}
        isRetrying={isFetching}
      />
    </main>
  );
}

export function NotPublic({ kind }: { kind: Kind }) {
  const t = useTranslations(`catalogue.notFound.${kind}`);

  return (
    <main className={`flex justify-center ${CLIENT_PAGE}`}>
      <AuthCard
        icon={
          <IconBox>
            <SearchX className="text-primary size-6" />
          </IconBox>
        }
        title={t("title")}
        subtitle={t("subtitle")}
      >
        <GoHomeLink />
      </AuthCard>
    </main>
  );
}
