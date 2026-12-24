import { createContext, use } from "react";

type EditorContextValue = {
  isDisabled: boolean;
  /** Attributes of the content area, for screen readers. */
  descriptionId?: string;
  isInvalid: boolean;
  onReady: () => void;
  /** Counts a running upload until the returned function is called. */
  trackUpload: () => () => void;
};

const EditorContext = createContext<EditorContextValue | null>(null);

export const EditorProvider = EditorContext.Provider;

export function useEditorContext() {
  const context = use(EditorContext);
  if (!context) throw new Error("useEditorContext needs an EditorProvider");

  return context;
}
