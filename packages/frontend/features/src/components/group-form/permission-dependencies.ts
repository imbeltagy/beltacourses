import type { PermissionCatalog } from "../../types/api/groups";

/** Each permission of the catalog with everything it depends on, through all levels. */
export type PermissionDependencies = ReadonlyMap<string, ReadonlySet<string>>;

export function toPermissionDependencies(
  catalog: PermissionCatalog,
): PermissionDependencies {
  const direct = new Map(
    Object.values(catalog)
      .flatMap((actions) => Object.values(actions))
      .map(({ permission, depends_on }) => [permission, depends_on]),
  );

  const collect = (permission: string, found: Set<string>): Set<string> => {
    for (const dependency of direct.get(permission) ?? []) {
      if (found.has(dependency)) continue;
      found.add(dependency);
      collect(dependency, found);
    }
    return found;
  };

  return new Map(
    [...direct.keys()].map((permission) => [
      permission,
      collect(permission, new Set()),
    ]),
  );
}

/** Adds the permission and everything it depends on. */
export function selectPermission(
  selected: readonly string[],
  permission: string,
  dependencies: PermissionDependencies,
): string[] {
  return [
    ...new Set([
      ...selected,
      ...(dependencies.get(permission) ?? []),
      permission,
    ]),
  ];
}

/** Removes the permission and everything that depends on it. */
export function deselectPermission(
  selected: readonly string[],
  permission: string,
  dependencies: PermissionDependencies,
): string[] {
  return selected.filter(
    (other) =>
      other !== permission && !dependencies.get(other)?.has(permission),
  );
}
