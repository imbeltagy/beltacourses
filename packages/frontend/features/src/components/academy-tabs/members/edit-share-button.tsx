"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import type { Academy, AcademyMember } from "../../../types/api/academies";
import { EditShareDialog } from "./edit-share-dialog";

export function EditShareButton({
  academy,
  member,
}: {
  academy: Academy;
  member: AcademyMember;
}) {
  const t = useTranslations("academies.members");
  const [isOpen, setIsOpen] = useState(false);
  const action =
    typeof member.profit_share === "number" ? "editShare" : "setShare";

  return (
    <>
      <Button
        size="sm"
        variant={action === "setShare" ? "primary" : "outline"}
        className="whitespace-nowrap"
        aria-label={t(`${action}Named`, { name: member.user.name })}
        onPress={() => setIsOpen(true)}
      >
        {t(action)}
      </Button>
      {isOpen && (
        <EditShareDialog
          academyId={academy.id}
          member={member}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
