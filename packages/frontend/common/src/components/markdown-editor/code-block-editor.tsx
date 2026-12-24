import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import {
  useCodeBlockEditorContext,
  type CodeBlockEditorDescriptor,
  type CodeBlockEditorProps,
} from "@mdxeditor/editor";
import { Button } from "../../ui";
import { useEditorContext } from "./editor-context";

export const codeBlockEditor: CodeBlockEditorDescriptor = {
  priority: 0,
  match: () => true,
  Editor: CodeBlockEditor,
};

function CodeBlockEditor({ code, focusEmitter }: CodeBlockEditorProps) {
  const t = useTranslations("markdownEditor.codeBlock");
  const { isDisabled } = useEditorContext();
  const { setCode, parentEditor, lexicalNode } = useCodeBlockEditorContext();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    focusEmitter.subscribe(() => textareaRef.current?.focus());
  }, [focusEmitter]);

  /** The box is inside the text area, so the editor would leave the keyboard focus in it. */
  function focusText() {
    parentEditor.getRootElement()?.focus({ preventScroll: true });
    parentEditor.update(() => void lexicalNode.selectNext());
  }

  function remove() {
    focusText();
    parentEditor.update(() => lexicalNode.remove());
  }

  return (
    <div contentEditable={false} className="relative">
      <textarea
        ref={textareaRef}
        dir="ltr"
        value={code}
        rows={code.split("\n").length}
        readOnly={isDisabled}
        aria-label={t("label")}
        spellCheck={false}
        autoCapitalize="off"
        wrap="off"
        className="bg-surface-secondary focus-visible:ring-focus block w-full resize-none rounded-xl px-4 py-3.5 pe-12 font-mono text-sm leading-[1.6] outline-none focus-visible:ring-2"
        onChange={(event) => setCode(event.target.value)}
        onKeyDown={(event) => {
          // The keys belong to this box, not to the text around it.
          event.stopPropagation();
          if (event.key === "Escape") focusText();
          if (event.key === "Backspace" && code === "") {
            event.preventDefault();
            remove();
          }
        }}
      />
      {!isDisabled && (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={t("remove")}
          className="absolute top-2 right-2"
          onPress={remove}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
