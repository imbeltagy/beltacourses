"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, buttonVariants, toast } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link, useRouter } from "@repo/frontend/i18n/navigation";
import { useBuyCourse } from "../../../../api/hooks/purchases/buy-course-hook";
import { useGetPendingPurchase } from "../../../../api/hooks/purchases/get-pending-purchase-hook";
import { useListMyPurchases } from "../../../../api/hooks/purchases/list-my-purchases-hook";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { useIsSignedIn } from "../../../../components/session";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import { useSendConfirmationEmail } from "../../../../hooks/use-send-confirmation-email";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import { localizeError } from "../../../../utils/localize-error";
import { withQuery } from "../../../../utils/with-query";

type Props = { course: CatalogueCourseDetails };

/** Buy, get, or go on with the payment, depending on who looks. */
export function BuyPanel({ course }: Props) {
  return useIsSignedIn() ? (
    <SignedInBuy course={course} />
  ) : (
    <Link
      href={withQuery("/login", { redirect_to: `/courses/${course.id}` })}
      className={buttonVariants({ fullWidth: true })}
    >
      <BuyLabel course={course} />
    </Link>
  );
}

function BuyLabel({ course }: Props) {
  const t = useTranslations("learning");

  return course.price_cents === 0 ? t("get") : t("buy");
}

function SignedInBuy({ course }: Props) {
  const t = useTranslations("learning");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const time = useDateLabel();
  const { data: user } = useGetCurrentUser();
  const pendingQuery = useGetPendingPurchase(course.id);
  // Refused to an unconfirmed user, who cannot have bought anything.
  const refunded = useListMyPurchases(
    { status: "refunded", limit: 100 },
    { enabled: user?.confirmed === true },
  );
  const { mutateAsync: buy, isPending, data: result } = useBuyCourse();
  const isBusy = useRef(false);
  const pending = pendingQuery.data?.purchase;
  useRefetchAt(pending?.expires_at, pendingQuery.refetch);

  if (user && !user.confirmed) return <ConfirmToBuy email={user.email} />;

  async function press() {
    // A second press while the first is on its way asks once.
    if (isBusy.current) return;
    isBusy.current = true;

    const answer = await buy(course.id);
    if (answer.success && answer.data.status === "completed") {
      toast.success(t("added"));
    } else if (answer.success) {
      router.push(`/purchases/${answer.data.id}/checkout`);
    }
    isBusy.current = false;
  }

  return (
    <div className="flex flex-col gap-2">
      {refunded.data?.data.some(({ course_id }) => course_id === course.id) && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{t("refundedNote")}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {result && !result.success && (
        <ErrorAlert
          message={localizeError(tErrors, result.error, "buyCourse")}
        />
      )}
      {pending ? (
        <>
          <Link
            href={`/purchases/${pending.id}/checkout`}
            className={buttonVariants({ fullWidth: true })}
          >
            {t("continuePayment")}
          </Link>
          <p className="text-muted text-center text-sm">
            {t("reservedUntil", { time: time.time(pending.expires_at) })}
          </p>
        </>
      ) : (
        <Button
          fullWidth
          isDisabled={pendingQuery.isPending}
          isPending={isPending}
          onPress={() => void press()}
        >
          <BuyLabel course={course} />
        </Button>
      )}
    </div>
  );
}

function ConfirmToBuy({ email }: { email: string }) {
  const t = useTranslations("learning");
  const tConfirm = useTranslations("emailConfirmation");
  const { sendConfirmationEmail, isPending, status } =
    useSendConfirmationEmail();

  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <p className="text-muted text-sm">
        {status === "notSent"
          ? t("confirmToBuy", { email })
          : tConfirm(`${status}.description`, { email })}
      </p>
      <Button fullWidth isPending={isPending} onPress={sendConfirmationEmail}>
        {status === "notSent" ? tConfirm("submit") : tConfirm("sent.sendAgain")}
      </Button>
    </div>
  );
}
