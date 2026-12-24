import type { Key } from "@repo/frontend/ui";
import type { OutlineModule } from "../../../../types/api/courses";

export const MODULE_KEY = "module:";
export const LECTURE_KEY = "lecture:";
/** The row under a module that adds a lecture. A lecture dropped before it lands last. */
export const ADD_KEY = "add:";

export type DropPosition = "before" | "after" | "on";

const insertAt = <T>(list: T[], index: number, item: T) => [
  ...list.slice(0, index),
  item,
  ...list.slice(index),
];

export const toId = (key: Key) =>
  String(key).slice(String(key).indexOf(":") + 1);
export const isKind = (key: Key, kind: string) => String(key).startsWith(kind);

export function canDrop(
  dragged: "module" | "lecture",
  target: Key,
  position: DropPosition,
) {
  if (dragged === "module") {
    return isKind(target, MODULE_KEY) && position !== "on";
  }
  if (isKind(target, LECTURE_KEY)) return position !== "on";
  if (isKind(target, ADD_KEY)) return position === "before";
  return position === "on";
}

/** The outline after `dragged` moved to the target, or `undefined` when nothing changes. */
export function moveOutline(
  modules: OutlineModule[],
  dragged: Key,
  target: Key,
  position: DropPosition,
): OutlineModule[] | undefined {
  if (dragged === target) return;

  const moved = isKind(dragged, MODULE_KEY)
    ? moveModule(modules, toId(dragged), toId(target), position)
    : moveLecture(modules, toId(dragged), target, position);

  const order = (list: OutlineModule[]) =>
    list.map(({ id, lectures }) => [id, lectures.map((lecture) => lecture.id)]);
  if (JSON.stringify(order(moved)) === JSON.stringify(order(modules))) return;

  return moved;
}

function moveModule(
  modules: OutlineModule[],
  draggedId: string,
  targetId: string,
  position: DropPosition,
) {
  const dragged = modules.find(({ id }) => id === draggedId);
  if (!dragged) return modules;

  const rest = modules.filter(({ id }) => id !== draggedId);
  const index =
    rest.findIndex(({ id }) => id === targetId) +
    (position === "after" ? 1 : 0);

  return insertAt(rest, index, dragged);
}

function moveLecture(
  modules: OutlineModule[],
  draggedId: string,
  target: Key,
  position: DropPosition,
) {
  const dragged = modules
    .flatMap(({ lectures }) => lectures)
    .find(({ id }) => id === draggedId);
  if (!dragged) return modules;

  const without = modules.map((module) => ({
    ...module,
    lectures: module.lectures.filter(({ id }) => id !== draggedId),
  }));
  const targetId = toId(target);

  return without.map((module) => {
    if (!isKind(target, LECTURE_KEY)) {
      return module.id === targetId
        ? { ...module, lectures: [...module.lectures, dragged] }
        : module;
    }

    const found = module.lectures.findIndex(({ id }) => id === targetId);
    if (found < 0) return module;

    const index = found + (position === "after" ? 1 : 0);
    return { ...module, lectures: insertAt(module.lectures, index, dragged) };
  });
}
