"use client";

import { useId, useMemo } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { cn } from "@repo/frontend/utils";
import type { PermissionCatalog } from "../../types/api/groups";
import { PermissionResource } from "./permission-resource";
import {
  cycleResource,
  deselectPermission,
  resourceState,
  selectPermission,
  toPermissionDependencies,
} from "./permission-selection";

/** The form value is the flat list of selected permissions, which is what the API takes. */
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
        const selected: string[] = value;

        return (
          <fieldset aria-describedby={hintId}>
            <legend
              className={cn("text-sm font-medium", error && "text-danger")}
            >
              {t("permissions")}
            </legend>
            <p id={hintId} className="text-muted mt-1 text-sm">
              {t("permissionsHint")}
            </p>
            {error?.message && (
              <p className="text-danger mt-1 text-sm">{error.message}</p>
            )}

            <div className="mt-2 divide-y border-y">
              {Object.entries(catalog).map(([resource, actions]) => {
                const permissions = Object.values(actions).map(
                  ({ permission }) => permission,
                );

                return (
                  <PermissionResource
                    key={resource}
                    name={resource.toLowerCase()}
                    permissions={permissions}
                    selected={selected}
                    state={resourceState(selected, permissions)}
                    onCycle={() =>
                      onChange(
                        cycleResource(selected, permissions, dependencies),
                      )
                    }
                    onToggle={(permission, isSelected) =>
                      onChange(
                        (isSelected ? selectPermission : deselectPermission)(
                          selected,
                          permission,
                          dependencies,
                        ),
                      )
                    }
                  />
                );
              })}
            </div>
          </fieldset>
        );
      }}
    />
  );
}
