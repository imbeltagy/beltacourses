"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSetProfitShare } from "../../../api/hooks/academies/set-profit-share-hook";
import type { AcademyMember } from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";
import { toPercent } from "../../../utils/percent";
import type { ShareInputs } from "./share-schema";
import { useShareForm } from "./use-share-form";

export function useShareSubmit({
  academyId,
  member,
  onSaved,
}: {
  academyId: string;
  member: AcademyMember;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: setShare } = useSetProfitShare(academyId);
  const form = useShareForm(member.profit_share);

  const submit: SubmitHandler<ShareInputs> = async ({ share }) => {
    const result = await setShare({
      userId: member.user.id,
      profitShare: toPercent(share),
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "setProfitShare"),
      });
      return;
    }

    toast.success(tActions("shareSaved"));
    onSaved();
  };

  return { form, onSubmit: form.handleSubmit(submit) };
}
