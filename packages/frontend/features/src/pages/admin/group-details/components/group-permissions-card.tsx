"use client";

import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import { DetailsCard } from "../../../../components/details-card";

export function GroupPermissionsCard({
  permissions,
}: {
  permissions: string[];
}) {
  const t = useTranslations("admin.groups.form");

  return (
    <DetailsCard title={t("permissions")} className="max-w-3xl">
      <dl className="flex flex-col gap-3">
        {groupByResource(permissions).map(([resource, ofResource]) => (
          <div key={resource} className="flex gap-4">
            <dt className="w-36 shrink-0 font-medium capitalize max-sm:w-24">
              {resource}
            </dt>
            <dd className="flex flex-wrap gap-2">
              {ofResource.map((permission) => (
                <span key={permission} dir="ltr">
                  <StatusBadge variant="secondary">{permission}</StatusBadge>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </DetailsCard>
  );
}

/** `users:read` belongs to `users`. */
function groupByResource(permissions: string[]): [string, string[]][] {
  const groups = new Map<string, string[]>();

  for (const permission of permissions) {
    const [resource = ""] = permission.split(":");
    groups.set(resource, [...(groups.get(resource) ?? []), permission]);
  }

  return [...groups];
}
