"use client";

import { Ellipsis } from "lucide-react";
import { Dropdown } from "@repo/frontend/ui";

/** The actions that do not fit beside the others. Its children are `Dropdown.Item`s. */
export function MoreMenu({
  label,
  onAction,
  children,
}: {
  label: string;
  onAction: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={label}
        className="hover:bg-default focus-visible:ring-focus/50 inline-flex size-8 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
      >
        <Ellipsis aria-hidden className="size-4" />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu onAction={(key) => onAction(String(key))}>
          {children}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
