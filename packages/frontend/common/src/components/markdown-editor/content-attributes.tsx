import { useEffect, useLayoutEffect, useRef } from "react";
import { contentEditableRef$, useCellValue } from "@mdxeditor/editor";
import { useEditorContext } from "./editor-context";

/** Puts on the content area the attributes that MDXEditor has no props for. */
export function ContentAttributes() {
  const wrapper = useCellValue(contentEditableRef$)?.current;
  const { descriptionId, isInvalid, isDisabled, onReady } = useEditorContext();
  const onReadyRef = useRef(onReady);

  // Before the browser paints, so the loading text and the editor never show together.
  useLayoutEffect(() => {
    if (wrapper) onReadyRef.current();
  }, [wrapper]);

  useEffect(() => {
    const content = wrapper?.querySelector("[contenteditable]");
    if (!content) return;

    content.setAttribute("aria-multiline", "true");
    content.setAttribute("aria-invalid", String(isInvalid));
    content.setAttribute("aria-disabled", String(isDisabled));
    if (descriptionId) content.setAttribute("aria-describedby", descriptionId);
    else content.removeAttribute("aria-describedby");
  }, [wrapper, descriptionId, isInvalid, isDisabled]);

  return null;
}
