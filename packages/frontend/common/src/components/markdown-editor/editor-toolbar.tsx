import { useRef } from "react";
import { useTranslations } from "next-intl";
import {
  Bold,
  Code,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  type LucideIcon,
} from "lucide-react";
import {
  applyFormat$,
  applyListType$,
  ButtonWithTooltip,
  currentBlockType$,
  currentFormat$,
  currentListType$,
  insertCodeBlock$,
  IS_BOLD,
  IS_CODE,
  IS_ITALIC,
  linkDialogState$,
  openLinkEditDialog$,
  Separator,
  UndoRedo,
  useCellValues,
  usePublisher,
} from "@mdxeditor/editor";
import { useEditorContext } from "./editor-context";
import { useToggleBlock } from "./use-toggle-block";

export function EditorToolbar({
  onPickImages,
}: {
  onPickImages: (files: File[]) => void;
}) {
  const t = useTranslations("markdownEditor.toolbar");
  const { isDisabled } = useEditorContext();
  const [format, blockType, listType, linkState] = useCellValues(
    currentFormat$,
    currentBlockType$,
    currentListType$,
    linkDialogState$,
  );
  const applyFormat = usePublisher(applyFormat$);
  const applyList = usePublisher(applyListType$);
  const openLinkDialog = usePublisher(openLinkEditDialog$);
  const insertCodeBlock = usePublisher(insertCodeBlock$);
  const toggleBlock = useToggleBlock();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <fieldset disabled={isDisabled} className="contents">
      <UndoRedo />
      <Separator />
      <ToolbarButton
        title={t("heading")}
        icon={Heading2}
        isActive={blockType === "h2"}
        onClick={() => toggleBlock("h2")}
      />
      <ToolbarButton
        title={t("bold")}
        icon={Bold}
        isActive={(format & IS_BOLD) !== 0}
        onClick={() => applyFormat("bold")}
      />
      <ToolbarButton
        title={t("italic")}
        icon={Italic}
        isActive={(format & IS_ITALIC) !== 0}
        onClick={() => applyFormat("italic")}
      />
      <ToolbarButton
        title={t("link")}
        icon={Link}
        isActive={linkState.type === "preview"}
        onClick={() => openLinkDialog()}
      />
      <Separator />
      <ToolbarButton
        title={t("bulletedList")}
        icon={List}
        isMirrored
        isActive={listType === "bullet"}
        onClick={() => applyList(listType === "bullet" ? "" : "bullet")}
      />
      <ToolbarButton
        title={t("numberedList")}
        icon={ListOrdered}
        isActive={listType === "number"}
        onClick={() => applyList(listType === "number" ? "" : "number")}
      />
      <ToolbarButton
        title={t("quote")}
        icon={Quote}
        isMirrored
        isActive={blockType === "quote"}
        onClick={() => toggleBlock("quote")}
      />
      <ToolbarButton
        title={t("code")}
        icon={Code}
        isActive={(format & IS_CODE) !== 0}
        onClick={() => applyFormat("code")}
      />
      <ToolbarButton
        title={t("codeBlock")}
        icon={SquareCode}
        onClick={() => insertCodeBlock({})}
      />
      <Separator />
      <ButtonWithTooltip
        title={t("addImage")}
        onPointerDown={keepSelection}
        onClick={() => fileInputRef.current?.click()}
      >
        <ImageIcon aria-hidden />
        {t("image")}
      </ButtonWithTooltip>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          onPickImages([...(event.target.files ?? [])]);
          // Lets the person choose the same file again.
          event.target.value = "";
        }}
      />
    </fieldset>
  );
}

function ToolbarButton({
  title,
  icon: Icon,
  isActive,
  isMirrored,
  onClick,
}: {
  title: string;
  icon: LucideIcon;
  /** Left out for an action that is not on or off. */
  isActive?: boolean;
  isMirrored?: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonWithTooltip
      title={title}
      aria-pressed={isActive}
      onPointerDown={keepSelection}
      onClick={onClick}
    >
      <Icon aria-hidden className={isMirrored ? "rtl:-scale-x-100" : ""} />
    </ButtonWithTooltip>
  );
}

function keepSelection(event: React.PointerEvent) {
  event.preventDefault();
}
