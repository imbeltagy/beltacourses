"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";

export function ChangeRoleWarning({
  isPending,
  onBack,
  onConfirm,
}: {
  isPending: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("changeRole.confirm");
  const tCommon = useTranslations("common");
  const backRef = useRef<HTMLButtonElement>(null);

  // The button that opened this step is gone, and the focus with it.
  useEffect(() => backRef.current?.focus(), []);

  return (
    <Modal.Footer className="mt-5 flex-wrap">
      <Button
        ref={backRef}
        variant="tertiary"
        isDisabled={isPending}
        onPress={onBack}
      >
        {tCommon("back")}
      </Button>
      <Button isPending={isPending} onPress={onConfirm}>
        {t("submit")}
      </Button>
    </Modal.Footer>
  );
}
