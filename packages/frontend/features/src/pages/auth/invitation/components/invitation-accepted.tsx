"use client";

import { useTranslations } from "next-intl";
import { CircleCheck } from "lucide-react";
import { Card } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { GoHomeLink } from "../../../../components/go-home-link";
import { IconBox } from "../../../../components/icon-box";
import type { InvitationLookup } from "../../../../types/api/academies";
import { GoToAcademyLink } from "./go-to-academy-link";

export function InvitationAccepted({
  invitation: { academy, role },
}: {
  invitation: InvitationLookup;
}) {
  const t = useTranslations("invitation.accepted");

  return (
    <AuthCard
      icon={
        <IconBox>
          <CircleCheck className="text-success size-6" />
        </IconBox>
      }
      title={t("title", { academy: academy.name })}
      subtitle={t(`subtitle.${role}`)}
    >
      <Card.Footer className="flex-col gap-3 p-0">
        <GoToAcademyLink academyId={academy.id} />
        <GoHomeLink variant="outline" />
      </Card.Footer>
    </AuthCard>
  );
}
