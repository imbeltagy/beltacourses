"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useGetMyPurchase } from "../../../../api/hooks/purchases/get-my-purchase-hook";
import { RequestFailed } from "../../../../components/request-failed";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { Checkout } from "./checkout";
import { CheckoutResult } from "./checkout-result";

export function CheckoutContent({ id }: { id: string | undefined }) {
  return (
    <main className="bg-secondary flex-1 px-4 py-10 md:py-16">
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <RequireConfirmedEmail area="learning">
          {id ? <Found id={id} /> : <Missing />}
        </RequireConfirmedEmail>
      </div>
    </main>
  );
}

function Missing() {
  const t = useTranslations("checkout");

  return (
    <CheckoutResult
      title={t("notFoundTitle")}
      body={t("notFoundBody")}
      href="/purchases"
      action={t("toPurchases")}
    />
  );
}

function Found({ id }: { id: string }) {
  const t = useTranslations("checkout");
  const tErrors = useTranslations("errors");
  const { data, error, isFetching, refetch } = useGetMyPurchase(id);
  const code = errorCode(error);

  if (data) return <Checkout purchase={data} refetch={refetch} />;
  if (code === "PURCHASE_NOT_FOUND") return <Missing />;
  if (code) {
    return (
      <RequestFailed
        title={t("failedTitle")}
        subtitle={t("failedSubtitle")}
        message={localizeError(tErrors, code, "getPurchase")}
        retry={() => void refetch()}
        isRetrying={isFetching}
      />
    );
  }

  return <Skeleton className="h-96 w-full" />;
}
