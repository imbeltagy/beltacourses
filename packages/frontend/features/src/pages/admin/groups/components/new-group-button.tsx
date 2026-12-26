"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { CreateGroupDrawer } from "./create-group-drawer";

export function NewGroupButton() {
  const t = useTranslations("admin.groups");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setIsOpen(true)}>
        <Plus aria-hidden />
        {t("new")}
      </Button>
      {isOpen && <CreateGroupDrawer onClose={() => setIsOpen(false)} />}
    </>
  );
}
