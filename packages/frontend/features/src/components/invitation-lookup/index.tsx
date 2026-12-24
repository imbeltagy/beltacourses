"use client";

import { useTranslations } from "next-intl";
import { useLookupInvitation } from "../../api/hooks/invitations/lookup-invitation-hook";
import type { InvitationLookup as Invitation } from "../../types/api/academies";
import { errorCode } from "../../utils/action-error";
import { localizeError } from "../../utils/localize-error";
import { CheckingSession } from "../checking-session";
import { InvalidInvitation } from "../invalid-invitation";
import { RequestFailed } from "../request-failed";
import { INVALID_TOKEN_ERRORS } from "./constants";

/** Renders its children once the API has said what the token is for. */
export function InvitationLookup({
  token,
  children,
}: {
  token: string;
  children: (invitation: Invitation) => React.ReactNode;
}) {
  const t = useTranslations("invitation.failed");
  const tErrors = useTranslations("errors");
  const {
    data: invitation,
    error,
    errorUpdateCount,
    isFetching,
    refetch,
  } = useLookupInvitation(token);
  const code = errorCode(error);

  if (!token || (code && INVALID_TOKEN_ERRORS.includes(code))) {
    return <InvalidInvitation />;
  }
  if (invitation) return children(invitation);
  // A retry clears the error, but not this count.
  if (errorUpdateCount === 0) return <CheckingSession />;

  return (
    <RequestFailed
      title={t("title")}
      subtitle={t("subtitle")}
      message={code && localizeError(tErrors, code, "lookupInvitation")}
      retry={() => void refetch()}
      isRetrying={isFetching}
    />
  );
}
