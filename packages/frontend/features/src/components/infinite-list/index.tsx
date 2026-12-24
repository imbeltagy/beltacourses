"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button, Spinner } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { errorCode } from "../../utils/action-error";
import { localizeError } from "../../utils/localize-error";

type Loading<T> = {
  data: T[] | undefined;
  error: Error | null;
  hasNextPage: boolean;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  refetch: () => unknown;
};

/** A grid that loads its next page when its end comes into view. */
export function InfiniteList<T extends { id: string }>({
  list: {
    data,
    error,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  },
  renderItem,
  className,
  empty,
}: {
  list: Loading<T>;
  renderItem: (item: T) => React.ReactNode;
  className: string;
  empty: React.ReactNode;
}) {
  const t = useTranslations("catalogue");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const end = useRef<HTMLDivElement>(null);
  const code = errorCode(error);
  const canLoad = hasNextPage && !isFetching && !code;

  useEffect(() => {
    const target = end.current;
    if (!target || !canLoad) return;

    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && fetchNextPage(),
      { rootMargin: "200px" },
    );
    observer.observe(target);

    return () => observer.disconnect();
  }, [canLoad, fetchNextPage]);

  const retry = () => (data ? fetchNextPage() : refetch());

  return (
    <>
      {data && data.length > 0 && (
        <ul className={className}>
          {data.map((item) => (
            <li key={item.id}>{renderItem(item)}</li>
          ))}
        </ul>
      )}
      {data?.length === 0 && !hasNextPage && empty}

      <div ref={end} className="flex flex-col items-center gap-3 py-6">
        {code ? (
          <>
            <ErrorAlert message={localizeError(tErrors, code, "search")} />
            <Button
              variant="outline"
              isPending={isFetching}
              onPress={() => void retry()}
            >
              {tCommon("tryAgain")}
            </Button>
          </>
        ) : !data || isFetchingNextPage ? (
          <p
            className="text-muted flex items-center gap-2 text-sm"
            role="status"
          >
            <Spinner size="sm" />
            {t("loading")}
          </p>
        ) : (
          !hasNextPage &&
          data.length > 0 && <p className="text-muted text-sm">{t("end")}</p>
        )}
      </div>
    </>
  );
}
