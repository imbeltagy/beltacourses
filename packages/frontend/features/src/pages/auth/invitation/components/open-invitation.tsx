"use client";

import { useTranslations } from "next-intl";
import { Alert, Button, Card } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { IdentityItem } from "../../../../components/identity-item";
import { InvitedAcademy } from "../../../../components/invited-academy";
import type { InvitationLookup } from "../../../../types/api/academies";
import type { User } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";
import { ALREADY_ACADEMY_MEMBER } from "../constants";
import type { OpenInvitationState } from "../hooks/use-answer-invitation";
import { GoToAcademyLink } from "./go-to-academy-link";

export function OpenInvitation({
  invitation,
  user,
  state: { pending, failure },
  onAccept,
  onDecline,
}: {
  invitation: InvitationLookup;
  user: User;
  state: OpenInvitationState;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const t = useTranslations("invitation");
  const isMember = failure?.error === ALREADY_ACADEMY_MEMBER;

  return (
    <AuthCard
      title={t("title", { academy: invitation.academy.name })}
      subtitle={t(`accept.subtitle.${invitation.role}`)}
    >
      <InvitedAcademy invitation={invitation} />

      <div className="flex flex-col gap-2">
        <p className="text-muted text-sm font-medium">
          {t("accept.yourAccount")}
        </p>
        <IdentityItem
          name={user.name}
          imageUrl={user.avatar?.url}
          detail={user.email}
        />
      </div>

      {failure && <AnswerFailure {...failure} />}

      <Card.Footer className="flex-col gap-3 p-0">
        {isMember ? (
          <GoToAcademyLink academyId={invitation.academy.id} />
        ) : (
          <>
            <Button
              className="w-full cursor-pointer"
              isPending={pending === "accept"}
              isDisabled={pending === "decline"}
              onPress={onAccept}
              size="lg"
              variant="primary"
            >
              {t("accept.submit")}
            </Button>
            <Button
              className="w-full cursor-pointer"
              isPending={pending === "decline"}
              isDisabled={pending === "accept"}
              onPress={onDecline}
              size="lg"
              variant="outline"
            >
              {t("accept.decline")}
            </Button>
          </>
        )}
      </Card.Footer>
    </AuthCard>
  );
}

function AnswerFailure({
  answer,
  error,
}: NonNullable<OpenInvitationState["failure"]>) {
  const t = useTranslations("invitation");
  const tErrors = useTranslations("errors");

  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {error === ALREADY_ACADEMY_MEMBER
            ? t("accept.alreadyMember")
            : localizeError(tErrors, error, `${answer}Invitation`)}
        </Alert.Title>
      </Alert.Content>
    </Alert>
  );
}
