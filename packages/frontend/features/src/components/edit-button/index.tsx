"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@repo/frontend/ui";

/** Opens a dialog. It is mounted only while open, so it always starts from the saved values. */
export function EditButton({
  label,
  renderDialog,
}: {
  label: string;
  renderDialog: (close: () => void) => React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onPress={() => setIsOpen(true)}>
        <Pencil aria-hidden="true" />
        {label}
      </Button>
      {isOpen && renderDialog(() => setIsOpen(false))}
    </>
  );
}
