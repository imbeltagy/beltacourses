"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetPlatformFees } from "../../../../api/hooks/fees/get-platform-fees-hook";
import { DetailsCard } from "../../../../components/details-card";
import { EditButton } from "../../../../components/edit-button";
import { PageWrapper } from "../../../../components/page-wrapper";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { useCan } from "../../../../hooks/use-can";
import type { PlatformFees } from "../../../../types/api/fees";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { EditFeesDialog } from "./edit-fees-dialog";

export function FeesContent({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const tErrors = useTranslations("errors");
  const { data: user } = useGetCurrentUser();
  const can = useCan();
  const { data, error } = useGetPlatformFees();
  // The API lets every user read the fees, but this page is for changing them.
  const code = user && !can("fees:update") ? "FORBIDDEN" : errorCode(error);

  return (
    <PageWrapper title={title} description={description}>
      {code ? (
        <ErrorAlert message={localizeError(tErrors, code, "getFees")} />
      ) : user && data ? (
        <FeesCard fees={data} />
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </PageWrapper>
  );
}

function FeesCard({ fees }: { fees: PlatformFees }) {
  const t = useTranslations("admin.fees");
  const format = useFormatter();

  return (
    <DetailsCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("platformFees")}</h2>
          <p className="text-muted">{t("takenFirst")}</p>
        </div>
        <EditButton
          label={t("edit")}
          renderDialog={(close) => (
            <EditFeesDialog fees={fees} onClose={close} />
          )}
        />
      </div>
      <dl className="border-separator mt-4 flex flex-col gap-3 border-t pt-4">
        {(["teacher", "academy"] as const).map((seller) => (
          <div key={seller} className="flex justify-between gap-4">
            <dt className="font-medium">{t(seller)}</dt>
            <dd className="font-semibold">
              {format.number(fees[seller] / 100, { style: "percent" })}
            </dd>
          </div>
        ))}
      </dl>
    </DetailsCard>
  );
}
