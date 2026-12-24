import type { ClipboardEvent, DragEvent } from "react";

const CONTENT_SELECTOR = ".mdxeditor-root-contenteditable";

function imagesOf(transfer: DataTransfer) {
  return [...transfer.files].filter((file) => file.type.startsWith("image/"));
}

/** Only the text itself: dialogs and code boxes keep the normal paste and drop. */
function isInContent(event: ClipboardEvent | DragEvent) {
  const target = event.target as Element;

  return (
    event.currentTarget.contains(target) &&
    target.closest(CONTENT_SELECTOR) !== null &&
    target.closest("textarea, input") === null
  );
}

function moveCaretTo(x: number, y: number) {
  const position = document.caretPositionFromPoint?.(x, y);
  const range = position ? null : document.caretRangeFromPoint?.(x, y);
  const node = position?.offsetNode ?? range?.startContainer;
  const offset = position?.offset ?? range?.startOffset ?? 0;

  if (node) document.getSelection()?.collapse(node, offset);
}

/** Pasting and dropping image files into the text. */
export function useImageTransfer(insertImages: (files: File[]) => void) {
  // The editor learns where the caret is from an event that the browser sends a moment later.
  const onImages = (images: File[]) => setTimeout(() => insertImages(images));

  return {
    onPasteCapture(event: ClipboardEvent) {
      if (!isInContent(event)) return;

      const images = imagesOf(event.clipboardData);
      // Word processors add a picture of the copied text; there the text is what counts.
      if (!images.length || event.clipboardData.getData("text/plain")) return;

      event.preventDefault();
      event.stopPropagation();
      onImages(images);
    },
    onDragOverCapture(event: DragEvent) {
      if (event.dataTransfer.types.includes("Files")) event.preventDefault();
    },
    onDropCapture(event: DragEvent) {
      if (!event.dataTransfer.types.includes("Files")) return;

      // Without this the browser leaves the page to open the file.
      event.preventDefault();
      event.stopPropagation();
      if (!isInContent(event)) return;

      const images = imagesOf(event.dataTransfer);
      if (!images.length) return;

      moveCaretTo(event.clientX, event.clientY);
      onImages(images);
    },
  };
}
