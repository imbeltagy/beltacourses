"use client";

import { useId, useMemo } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Checkbox, Label } from "@repo/frontend/ui";
import type { PermissionCatalog } from "../../types/api/groups";
import {
  deselectPermission,
  selectPermission,
  toPermissionDependencies,
} from "./permission-dependencies";

/**
 * One section per catalog resource, one checkbox per permission. The form
 * value is the flat list of selected permission strings, which is what the API
 * takes. The catalog is passed in rather than fetched: the page already has it.
 */
export function PermissionPicker({
  name,
  catalog,
}: {
  name: string;
  catalog: PermissionCatalog;
}) {
  const t = useTranslations("admin.groups.form");
  const { control } = useFormContext();
  const hintId = useId();
  const dependencies = useMemo(
    () => toPermissionDependencies(catalog),
    [catalog],
  );

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => {
        const selected: string[] = value ?? [];
        const toggle = (permission: string, checked: boolean) =>
          onChange(
            checked
              ? selectPermission(selected, permission, dependencies)
              : deselectPermission(selected, permission, dependencies),
          );

        return (
          <fieldset className="flex flex-col gap-3" aria-describedby={hintId}>
            <legend
              className={
                error
                  ? "mb-1 text-sm font-medium text-danger"
                  : "mb-1 text-sm font-medium text-muted"
              }
            >
              {t("permissions")}
            </legend>
            <p id={hintId} className="text-muted text-sm">
              {t("permissionsHint")}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(catalog).map(([resource, actions]) => (
                <div key={resource} className="rounded-md border p-3">
                  <div className="mb-2 text-sm font-semibold capitalize">
                    {resource.toLowerCase()}
                  </div>
                  <div className="flex flex-col gap-2">
                    {Object.entries(actions).map(([action, { permission }]) => (
                      <Checkbox
                        key={permission}
                        isSelected={selected.includes(permission)}
                        onChange={(checked) => toggle(permission, checked)}
                      >
                        <Checkbox.Content>
                          <Checkbox.Control>
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                          <Label
                            dir="ltr"
                            className="cursor-pointer font-mono text-xs font-normal"
                            title={action}
                          >
                            {permission}
                          </Label>
                        </Checkbox.Content>
                      </Checkbox>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {error?.message && (
              <p className="text-sm text-danger">{error.message}</p>
            )}
          </fieldset>
        );
      }}
    />
  );
}
