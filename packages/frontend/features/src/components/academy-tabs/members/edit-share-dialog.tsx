"use client";

import { useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import type { AcademyMember } from "../../../types/api/academies";
import { isValidPercent, toPercent } from "../../../utils/percent";
import { EditDialog } from "../../edit-dialog";
import { ShareSplit } from "./share-split";
import { useShareSubmit } from "./use-share-submit";

export function EditShareDialog({
  academyId,
  member,
  onClose,
}: {
  academyId: string;
  member: AcademyMember;
  onClose: () => void;
}) {
  const t = useTranslations("academies.members");
  const { form, onSubmit } = useShareSubmit({
    academyId,
    member,
    onSaved: onClose,
  });
  const share = useWatch({ control: form.control, name: "share" });

  return (
    <EditDialog
      title={t("shareTitle", { name: member.user.name })}
      size="lg"
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <p className="text-muted text-sm">{t("shareScope")}</p>
      <RHFInput
        name="share"
        label={t("shareLabel")}
        inputMode="numeric"
        dir="ltr"
      />
      {isValidPercent(share) && <ShareSplit share={toPercent(share)} />}
      <p className="text-muted text-xs">{t("sharePast")}</p>
    </EditDialog>
  );
}
