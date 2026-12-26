"use client";

import { useTranslations } from "next-intl";
import { Alert, Button, buttonVariants, toast } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link, useRouter } from "@repo/frontend/i18n/navigation";
import { useBuyCourse } from "../../../../api/hooks/purchases/buy-course-hook";
import { useGetPendingPurchase } from "../../../../api/hooks/purchases/get-pending-purchase-hook";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { useIsSignedIn } from "../../../../components/session";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { useIsMounted } from "../../../../hooks/use-is-mounted";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import { useSendConfirmationEmail } from "../../../../hooks/use-send-confirmation-email";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import { localizeError } from "../../../../utils/localize-error";
import { withQuery } from "../../../../utils/with-query";

type Props = { course: CatalogueCourseDetails };

/** Buy, get, or go on with the payment, depending on who looks. */
export function BuyPanel({
  course,
  wasRefunded,
}: Props & { wasRefunded: boolean }) {
  return useIsSignedIn() ? (
    <SignedInBuy course={course} wasRefunded={wasRefunded} />
  ) : (
    <Link
      href={withQuery("/login", { redirect_to: `/courses/${course.id}` })}
      className={buttonVariants({
        fullWidth: true,
        className: "button--highlight",
      })}
    >
      <BuyLabel course={course} />
    </Link>
  );
}

function BuyLabel({ course }: Props) {
  const t = useTranslations("learning");

  return course.price_cents === 0 ? t("get") : t("buy");
}

function SignedInBuy({
  course,
  wasRefunded,
}: Props & { wasRefunded: boolean }) {
  const t = useTranslations("learning");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const time = useDateLabel();
  const { data: user, isPending: isUserPending } = useGetCurrentUser();
  const pendingQuery = useGetPendingPurchase(course.id);
  const { mutateAsync: buy, isPending, data: result } = useBuyCourse();
  const isMounted = useIsMounted();
  const pending = pendingQuery.data?.purchase;
  useRefetchAt(pending?.expires_at, pendingQuery.refetch);

  const press = useSubmitOnce(async () => {
    const answer = await buy(course.id);
    if (answer.success && answer.data.status === "completed") {
      toast.success(t("added"));
    } else if (answer.success && isMounted()) {
      router.push(`/purchases/${answer.data.id}/checkout`);
    }
  });

  if (user && !user.confirmed) return <ConfirmToBuy email={user.email} />;

  return (
    <div className="flex flex-col gap-2">
      {wasRefunded && (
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
            className={buttonVariants({
              fullWidth: true,
              className: "button--highlight",
            })}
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
          className="button--highlight"
          isDisabled={pendingQuery.isPending || isUserPending}
          isPending={isPending}
          onPress={() => void press(undefined)}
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
