"use client";

import { useTranslations } from "next-intl";
import { Drawer, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetMyPurchase } from "../../../../api/hooks/purchases/get-my-purchase-hook";
import { useGetCatalogueCourse } from "../../../../api/hooks/catalogue/get-catalogue-course-hook";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { PurchaseSummary } from "./purchase-summary";

export function PurchaseDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const t = useTranslations("purchases");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const { data, error, refetch } = useGetMyPurchase(id);
  const course = useGetCatalogueCourse(data?.course_id ?? "", {
    enabled: !!data,
  });
  const code = errorCode(error);
  useRefetchAt(
    data?.status === "pending" ? data.expires_at : undefined,
    refetch,
  );

  return (
    <Drawer.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
      <Drawer.Content placement="right">
        <Drawer.Dialog aria-label={t("details")}>
          <Drawer.CloseTrigger aria-label={tCommon("close")} />
          <Drawer.Header>
            <Drawer.Heading className="text-lg font-semibold wrap-anywhere">
              {data?.course_title ?? t("details")}
            </Drawer.Heading>
          </Drawer.Header>
          <Drawer.Body className="text-foreground">
            {code ? (
              <ErrorAlert
                message={localizeError(tErrors, code, "getPurchase")}
              />
            ) : data ? (
              <PurchaseSummary purchase={data} course={course.data} />
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
