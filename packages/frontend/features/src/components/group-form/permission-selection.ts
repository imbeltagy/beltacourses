import type { PermissionCatalog } from "../../types/api/groups";

/** Each permission of the catalog with everything it depends on, through all levels. */
export type PermissionDependencies = ReadonlyMap<string, ReadonlySet<string>>;

/** `some` is also full access (`users:*`), which stands for the others without choosing them. */
export type ResourceState = "none" | "some" | "all";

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

export function resourceState(
  selected: readonly string[],
  permissions: readonly string[],
): ResourceState {
  if (!permissions.some((permission) => selected.includes(permission))) {
    return "none";
  }

  return withoutFullAccess(permissions).every((permission) =>
    selected.includes(permission),
  )
    ? "all"
    : "some";
}

/** Goes from none to full access, then to every single permission, then back to none. */
export function cycleResource(
  selected: readonly string[],
  permissions: readonly string[],
  dependencies: PermissionDependencies,
): string[] {
  switch (resourceState(selected, permissions)) {
    case "none":
      return change(
        selected,
        { add: permissions.filter(isFullAccess) },
        dependencies,
      );
    case "some":
      return change(
        selected,
        { add: withoutFullAccess(permissions) },
        dependencies,
      );
    case "all":
      return change(selected, { remove: permissions }, dependencies);
  }
}

/** Adds the permission and everything it depends on. */
export const selectPermission = (
  selected: readonly string[],
  permission: string,
  dependencies: PermissionDependencies,
) => change(selected, { add: [permission] }, dependencies);

/** Removes the permission and everything that depends on it. */
export const deselectPermission = (
  selected: readonly string[],
  permission: string,
  dependencies: PermissionDependencies,
) => change(selected, { remove: [permission] }, dependencies);

const resourceOf = (permission: string) => permission.split(":")[0];

const isFullAccess = (permission: string) => permission.endsWith(":*");

const withoutFullAccess = (permissions: readonly string[]) =>
  permissions.filter((permission) => !isFullAccess(permission));

const isGranted = (selected: ReadonlySet<string>, permission: string) =>
  selected.has(permission) || selected.has(`${resourceOf(permission)}:*`);

function change(
  selected: readonly string[],
  {
    add = [],
    remove = [],
  }: { add?: readonly string[]; remove?: readonly string[] },
  dependencies: PermissionDependencies,
): string[] {
  const before = new Set(selected);
  const after = new Set(selected);
  for (const permission of remove) after.delete(permission);

  for (const permission of add) {
    // Full access and the single permissions of a resource replace each other.
    for (const other of [...after]) {
      if (
        resourceOf(other) === resourceOf(permission) &&
        isFullAccess(other) !== isFullAccess(permission)
      ) {
        after.delete(other);
      }
    }
    after.add(permission);
  }

  for (const permission of add) {
    for (const dependency of dependencies.get(permission) ?? []) {
      if (!isGranted(after, dependency)) after.add(dependency);
    }
  }

  // Only what this change took away counts: an older gap stays as it is.
  const lostDependency = (permission: string) =>
    [...(dependencies.get(permission) ?? [])].some(
      (dependency) =>
        isGranted(before, dependency) && !isGranted(after, dependency),
    );
  for (const permission of [...after]) {
    if (lostDependency(permission)) after.delete(permission);
  }

  return [...after];
}
