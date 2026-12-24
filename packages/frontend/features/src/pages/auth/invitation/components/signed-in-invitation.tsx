"use client";

import { useTranslations } from "next-intl";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { CheckingSession } from "../../../../components/checking-session";
import { InvitedAcademy } from "../../../../components/invited-academy";
import { OtherAccount } from "../../../../components/other-account";
import { RequestFailed } from "../../../../components/request-failed";
import type { InvitationLookup } from "../../../../types/api/academies";
import { errorCode } from "../../../../utils/action-error";
import { isSameEmail } from "../../../../utils/is-same-email";
import { localizeError } from "../../../../utils/localize-error";
import { AnswerInvitation } from "./answer-invitation";

export function SignedInInvitation({
  token,
  invitation,
}: {
  token: string;
  invitation: InvitationLookup;
}) {
  const t = useTranslations("invitation");
  const tErrors = useTranslations("errors");
  // A dead session needs no handling here: ApiClient clears the cookies and
  // reloads, which opens the invitation signed out.
  const {
    data: user,
    error,
    errorUpdateCount,
    isFetching,
    refetch,
  } = useGetCurrentUser();

  if (user) {
    return isSameEmail(user.email, invitation.email) ? (
      <AnswerInvitation token={token} invitation={invitation} user={user} />
    ) : (
      <OtherAccount
        subtitle={t("otherAccount", {
          currentEmail: user.email,
          invitedEmail: invitation.email,
        })}
      >
        <InvitedAcademy invitation={invitation} />
      </OtherAccount>
    );
  }

  // A retry clears the error, but not this count.
  if (errorUpdateCount === 0) return <CheckingSession />;

  const code = errorCode(error);

  return (
    <RequestFailed
      title={t("failed.title")}
      subtitle={t("failed.subtitle")}
      message={code && localizeError(tErrors, code, "getUser")}
      retry={() => void refetch()}
      isRetrying={isFetching}
    />
  );
}
