"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CircleCheck, Clock, Info, Lock, RotateCcw } from "lucide-react";
import { Alert, Button } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useGetCatalogueCourse } from "../../../../api/hooks/catalogue/get-catalogue-course-hook";
import { useBuyCourse } from "../../../../api/hooks/purchases/buy-course-hook";
import { useCompletePurchase } from "../../../../api/hooks/purchases/complete-purchase-hook";
import { useGetCourseProgress } from "../../../../api/hooks/learning/get-course-progress-hook";
import { useGetCourseViewer } from "../../../../api/hooks/learning/get-course-viewer-hook";
import { useByline } from "../../../../hooks/use-byline";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { useIsMounted } from "../../../../hooks/use-is-mounted";
import { useMoneyLabel } from "../../../../hooks/use-price-label";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type { PurchaseDetails } from "../../../../types/api/purchases";
import { lecturePath } from "../../../../utils/course-lectures";
import { localizeError } from "../../../../utils/localize-error";
import { CheckoutResult } from "./checkout-result";

export function Checkout({
  purchase,
  refetch,
}: {
  purchase: PurchaseDetails;
  refetch: () => unknown;
}) {
  const viewer = useGetCourseViewer(purchase.course_id);
  const completion = useCompletePurchase();
  const isPending = purchase.status === "pending";
  useRefetchAt(isPending ? purchase.expires_at : undefined, refetch);
  const isOwned =
    viewer.data?.owned ||
    (completion.data &&
      !completion.data.success &&
      completion.data.error === "COURSE_ALREADY_OWNED");

  if (purchase.status === "completed") return <Paid purchase={purchase} />;
  if (purchase.status === "refunded") return <Refunded purchase={purchase} />;
  if (isOwned) return <AlreadyOwned courseId={purchase.course_id} />;
  if (purchase.status === "expired") return <Expired purchase={purchase} />;

  return <Review purchase={purchase} completion={completion} />;
}

function Review({
  purchase,
  completion: { mutateAsync: complete, isPending, data },
}: {
  purchase: PurchaseDetails;
  completion: ReturnType<typeof useCompletePurchase>;
}) {
  const t = useTranslations("checkout");
  const tErrors = useTranslations("errors");
  const time = useDateLabel();
  const money = useMoneyLabel();
  const byline = useByline();
  const press = useSubmitOnce(() => complete(purchase.id));

  return (
    <>
      <h1 className="text-center text-3xl font-bold">{t("title")}</h1>
      {data && !data.success && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t("didNotGoThrough")}</Alert.Title>
            <Alert.Description>
              {localizeError(tErrors, data.error, "completePurchase")}
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      <section className="flex flex-col gap-3 bg-card rounded-2xl border p-5 sm:p-6">
        <h2 className="font-semibold">{t("order")}</h2>
        <div className="flex items-center gap-3">
          {purchase.thumbnail && (
            <Image
              unoptimized
              width={80}
              height={50}
              src={purchase.thumbnail.url}
              alt=""
              className="h-12 w-20 shrink-0 rounded-lg object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium wrap-anywhere">
              {purchase.course_title}
            </p>
            <p className="text-muted text-xs wrap-anywhere">
              {byline(purchase)}
            </p>
          </div>
        </div>
        <dl className="border-separator divide-separator divide-y border-t text-sm">
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-muted">{t("price")}</dt>
            <dd className="font-heading font-medium">
              {money(purchase.price_cents)}
            </dd>
          </div>
          <div className="flex justify-between gap-3 py-2 font-semibold">
            <dt>{t("total")}</dt>
            <dd className="font-heading">{money(purchase.price_cents)}</dd>
          </div>
        </dl>
        <p className="text-center text-sm font-medium">
          {t("reservedUntil", { time: time.time(purchase.expires_at) })}
        </p>
        <Button
          fullWidth
          isPending={isPending}
          onPress={() => void press(undefined)}
        >
          <Lock aria-hidden className="size-4" />
          {isPending ? t("completing") : t("continuePayment")}
        </Button>
        <p className="text-muted flex items-start gap-2 text-xs">
          <Info aria-hidden className="size-4 shrink-0" />
          {t("noMoney")}
        </p>
        <p className="text-muted flex items-start gap-2 text-xs">
          <Clock aria-hidden className="size-4 shrink-0" />
          {t("accessAtOnce")}
        </p>
        <p className="text-muted flex items-start gap-2 text-xs">
          <RotateCcw aria-hidden className="size-4 shrink-0" />
          {t("canRefund")}
        </p>
      </section>
    </>
  );
}

function Paid({ purchase }: { purchase: PurchaseDetails }) {
  const t = useTranslations("checkout");
  const { data } = useGetCourseProgress(purchase.course_id);
  const next = data?.next_lecture;

  return (
    <CheckoutResult
      icon={CircleCheck}
      title={t("paidTitle")}
      body={t("paidBody", { title: purchase.course_title })}
      href={
        next
          ? lecturePath(purchase.course_id, next.id)
          : `/courses/${purchase.course_id}`
      }
      action={t("startLearning")}
    />
  );
}

function Refunded({ purchase }: { purchase: PurchaseDetails }) {
  const t = useTranslations("checkout");

  return (
    <CheckoutResult
      title={t("refundedTitle")}
      body={t("refundedBody")}
      href={`/courses/${purchase.course_id}`}
      action={t("viewCourse")}
    />
  );
}

function AlreadyOwned({ courseId }: { courseId: string }) {
  const t = useTranslations("checkout");

  return (
    <CheckoutResult
      icon={CircleCheck}
      title={t("ownedTitle")}
      body={t("ownedBody")}
      href={`/courses/${courseId}`}
      action={t("viewCourse")}
    />
  );
}

function Expired({ purchase }: { purchase: PurchaseDetails }) {
  const t = useTranslations("checkout");
  const tErrors = useTranslations("errors");
  const money = useMoneyLabel();
  const router = useRouter();
  const { data: course } = useGetCatalogueCourse(purchase.course_id);
  const { mutateAsync: buy, isPending, data } = useBuyCourse();
  const isMounted = useIsMounted();
  const buyAgain = useSubmitOnce(async () => {
    const result = await buy(purchase.course_id);
    if (result.success && isMounted()) {
      router.push(`/purchases/${result.data.id}/checkout`);
    }
  });

  return (
    <CheckoutResult
      icon={Clock}
      title={t("expiredTitle")}
      body={t("expiredBody")}
      href={`/courses/${purchase.course_id}`}
      action={t("viewCourse")}
    >
      {data && !data.success && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {localizeError(tErrors, data.error, "buyCourse")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      {course && (
        <Button
          fullWidth
          isPending={isPending}
          onPress={() => void buyAgain(undefined)}
        >
          {t("buyAgain", { price: money(course.price_cents) })}
        </Button>
      )}
    </CheckoutResult>
  );
}
