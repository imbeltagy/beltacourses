"use client";

import { useTranslations } from "next-intl";
import { GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Button,
  Collection,
  DropIndicator,
  Tree,
  TreeItem,
  TreeItemContent,
  useDragAndDrop,
  type DropTarget,
  type Key,
} from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import type { OutlineModule } from "../../../../types/api/courses";
import {
  ADD_KEY,
  canDrop,
  isKind,
  LECTURE_KEY,
  MODULE_KEY,
  moveOutline,
  toId,
} from "../utils/move-outline";

const MODULE_DRAG = "application/x-course-module";
const LECTURE_DRAG = "application/x-course-lecture";
/** Nothing accepts it: these rows stay where they are. */
const FIXED_DRAG = "application/x-course-fixed";

export function Outline({
  modules,
  selected,
  newLectureModule,
  canEdit,
  onSelect,
  onAddLecture,
  onEditModule,
  onDeleteModule,
  onReorder,
}: {
  modules: OutlineModule[];
  /** The id of the open lecture. */
  selected: string | undefined;
  /** The module that holds the lecture which is not saved yet. */
  newLectureModule: string | undefined;
  canEdit: boolean;
  onSelect: (lectureId: string) => void;
  onAddLecture: (moduleId: string) => void;
  onEditModule: (module: OutlineModule) => void;
  onDeleteModule: (module: OutlineModule) => void;
  onReorder: (modules: OutlineModule[]) => void;
}) {
  const t = useTranslations("courses.curriculum");

  const titleOf = (key: Key) => {
    const id = toId(key);
    if (isKind(key, MODULE_KEY)) {
      return modules.find((module) => module.id === id)?.title ?? "";
    }
    return (
      modules
        .flatMap(({ lectures }) => lectures)
        .find((lecture) => lecture.id === id)?.title ?? t("newLecture")
    );
  };
  const isFixed = (key: Key) =>
    isKind(key, ADD_KEY) || key === `${LECTURE_KEY}new`;
  const typeOf = (key: Key) => {
    if (isFixed(key)) return FIXED_DRAG;
    return isKind(key, MODULE_KEY) ? MODULE_DRAG : LECTURE_DRAG;
  };

  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) =>
      [...keys].map((key) => ({
        [typeOf(key)]: String(key),
        "text/plain": titleOf(key),
      })),
    getDropOperation: (target: DropTarget, types) => {
      const dragged = types.has(MODULE_DRAG)
        ? "module"
        : types.has(LECTURE_DRAG)
          ? "lecture"
          : undefined;
      if (!dragged || target.type !== "item") return "cancel";

      return canDrop(dragged, target.key, target.dropPosition)
        ? "move"
        : "cancel";
    },
    onMove: ({ keys, target }) => {
      const [dragged] = keys;
      const moved =
        dragged !== undefined &&
        moveOutline(modules, dragged, target.key, target.dropPosition);
      if (moved) onReorder(moved);
    },
    renderDropIndicator: (target) => (
      <DropIndicator
        target={target}
        className="data-drop-target:border-accent data-drop-target:border-t-2"
      />
    ),
  });

  // React Aria wants these buttons on every row. A disabled, unseen one satisfies it where there is nothing to do.
  const placeholder = (slot: "drag" | "chevron") => (
    <Button slot={slot} isDisabled className="sr-only" aria-hidden />
  );
  const rowClass =
    "outline-none data-focus-visible:ring-focus data-focus-visible:ring-2 data-drop-target:ring-accent data-drop-target:ring-2 data-dragging:opacity-50 rounded-lg";
  const handle = (label: string) => (
    <Button
      slot="drag"
      isIconOnly
      size="sm"
      variant="ghost"
      className="text-muted size-7 min-w-7 cursor-grab"
      aria-label={label}
    >
      <GripVertical aria-hidden />
    </Button>
  );
  const action = (
    label: string,
    icon: React.ReactNode,
    onPress: () => void,
  ) => (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      className="size-7 min-w-7"
      aria-label={label}
      onPress={onPress}
    >
      {icon}
    </Button>
  );

  return (
    <Tree
      aria-label={t("outline")}
      className="flex flex-col gap-1"
      // Every module stays open.
      expandedKeys={modules.map((module) => MODULE_KEY + module.id)}
      dragAndDropHooks={canEdit ? dragAndDropHooks : undefined}
      onAction={(key) => {
        if (isKind(key, ADD_KEY)) onAddLecture(toId(key));
        else if (isKind(key, LECTURE_KEY) && toId(key) !== "new") {
          onSelect(toId(key));
        }
      }}
      items={modules.map((module, index) => ({ module, number: index + 1 }))}
      dependencies={[modules, selected, newLectureModule, canEdit]}
    >
      {({ module, number }) => (
        <TreeItem
          id={MODULE_KEY + module.id}
          textValue={module.title}
          className={rowClass}
        >
          <TreeItemContent>
            <div
              className={cn(
                "flex items-center gap-1 py-1",
                number > 1 && "mt-2 border-t pt-3",
              )}
            >
              {/* Modules are always open. */}
              {placeholder("chevron")}
              {canEdit && handle(t("moveModule", { title: module.title }))}
              <span className="min-w-0 flex-1 px-1 text-sm font-semibold wrap-anywhere">
                {t("moduleNumber", { number, title: module.title })}
              </span>
              {canEdit && (
                <>
                  {action(
                    t("editModule", { title: module.title }),
                    <Pencil aria-hidden />,
                    () => onEditModule(module),
                  )}
                  {action(
                    t("deleteModule", { title: module.title }),
                    <Trash2 aria-hidden />,
                    () => onDeleteModule(module),
                  )}
                </>
              )}
            </div>
          </TreeItemContent>
          <Collection
            items={[
              ...module.lectures.map(({ id, title }) => ({
                key: LECTURE_KEY + id,
                title,
              })),
              ...(newLectureModule === module.id
                ? [{ key: `${LECTURE_KEY}new`, title: t("newLecture") }]
                : []),
              ...(canEdit
                ? [{ key: ADD_KEY + module.id, title: t("addLecture") }]
                : []),
            ]}
            dependencies={[selected, canEdit]}
          >
            {({ key, title }) => (
              <TreeItem id={key} textValue={title} className={rowClass}>
                <TreeItemContent>
                  {isKind(key, ADD_KEY) ? (
                    <div className="hover:bg-default flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium">
                      {placeholder("drag")}
                      <Plus aria-hidden className="size-4" />
                      {title}
                    </div>
                  ) : (
                    <div
                      aria-current={toId(key) === selected || undefined}
                      className="hover:bg-default aria-current:bg-accent/15 flex cursor-pointer items-center gap-1 rounded-lg px-1 py-1 text-sm aria-current:font-semibold"
                    >
                      {canEdit &&
                        (isFixed(key) ? (
                          <span className="size-7">
                            {placeholder("drag")}
                          </span>
                        ) : (
                          handle(t("moveLecture", { title }))
                        ))}
                      <span className="min-w-0 flex-1 px-1 py-1 wrap-anywhere">
                        {title}
                      </span>
                    </div>
                  )}
                </TreeItemContent>
              </TreeItem>
            )}
          </Collection>
        </TreeItem>
      )}
    </Tree>
  );
}
