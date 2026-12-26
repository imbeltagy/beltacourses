"use client";

import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button, Checkbox, Disclosure, Label } from "@repo/frontend/ui";
import type { ResourceState } from "./permission-selection";

/** One resource of the catalog: its own checkbox, and its permissions under it. */
export function PermissionResource({
  name,
  permissions,
  selected,
  state,
  onCycle,
  onToggle,
}: {
  name: string;
  permissions: readonly string[];
  selected: readonly string[];
  state: ResourceState;
  onCycle: () => void;
  onToggle: (permission: string, isSelected: boolean) => void;
}) {
  const t = useTranslations("admin.groups.form");

  return (
    <Disclosure defaultExpanded className="py-2">
      <div className="flex items-center gap-2">
        <Button
          slot="trigger"
          variant="ghost"
          size="sm"
          isIconOnly
          aria-label={t("toggleResource", { resource: name })}
          className="group"
        >
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-aria-[expanded=false]:-rotate-90 rtl:group-aria-[expanded=false]:rotate-90"
          />
        </Button>
        <Checkbox
          isSelected={state === "all"}
          isIndeterminate={state === "some"}
          onChange={onCycle}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label className="font-semibold capitalize">{name}</Label>
          </Checkbox.Content>
        </Checkbox>
      </div>

      <Disclosure.Content>
        <Disclosure.Body className="flex flex-col gap-2.5 py-2 ps-16 pe-0">
          {permissions.map((permission) => (
            <Checkbox
              key={permission}
              isSelected={selected.includes(permission)}
              onChange={(isSelected) => onToggle(permission, isSelected)}
            >
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Label dir="ltr" className="font-mono text-xs font-normal">
                  {permission}
                </Label>
              </Checkbox.Content>
            </Checkbox>
          ))}
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
}
