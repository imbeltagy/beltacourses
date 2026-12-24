import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { useTranslations } from "next-intl";
import { Redo, Undo } from "lucide-react";
import {
  addComposerChild$,
  codeBlockPlugin,
  headingsPlugin,
  insertDecoratorNode$,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  MDXEditor,
  quotePlugin,
  realmPlugin,
  thematicBreakPlugin,
  toolbarPlugin,
  type MDXEditorProps,
  type IconKey,
  type MDXEditorMethods,
  type Realm,
  type Translation,
} from "@mdxeditor/editor";
import { codeBlockEditor } from "./code-block-editor";
import { ContentAttributes } from "./content-attributes";
import {
  $createContentImageNode,
  contentImagePlugin,
} from "./content-image-node";
import { EditorProvider } from "./editor-context";
import { EditorToolbar } from "./editor-toolbar";
import { ImageUpload, type UploadImage } from "./image-upload";
import { LinkDialog } from "./link-dialog";
import {
  htmlAsTextPlugin,
  skipEmptyBlocksPlugin,
  TO_MARKDOWN_OPTIONS,
} from "./markdown-dialect";
import { useImageTransfer } from "./use-image-transfer";

export type FormattedEditorProps = {
  /** Read once. To show another text, mount the component again with a new `key`. */
  initialValue: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onReady: () => void;
  /** The text cannot be shown with formatting. */
  onUnreadable: () => void;
  onUploadImage: UploadImage;
  trackUpload: () => () => void;
  label: string;
  descriptionId?: string;
  isDisabled: boolean;
  isInvalid: boolean;
  handleRef: Ref<{ focus: () => void }>;
};

const THEME: MDXEditorProps["lexicalTheme"] = {
  text: { strikethrough: "line-through" },
  list: {
    nested: { listitem: "markdown-editor__nested-item" },
    listitemChecked: "markdown-task markdown-task--done",
    listitemUnchecked: "markdown-task",
  },
};

export default function FormattedEditor({
  initialValue,
  onChange,
  onBlur,
  onReady,
  onUnreadable,
  onUploadImage,
  trackUpload,
  label,
  descriptionId,
  isDisabled,
  isInvalid,
  handleRef,
}: FormattedEditorProps) {
  const t = useTranslations("markdownEditor.toolbar");
  const editorRef = useRef<MDXEditorMethods>(null);
  const realmRef = useRef<Realm>(null);
  /** `initialValue` as MDXEditor writes it, for example with other bullet marks. It is not a change of the writer. */
  const normalizedRef = useRef(initialValue);

  useImperativeHandle(handleRef, () => ({
    focus: () => editorRef.current?.focus(),
  }));

  function insertImages(files: File[]) {
    if (isDisabled) return;

    for (const file of files) {
      const upload = new ImageUpload(file, onUploadImage);
      realmRef.current?.pub(insertDecoratorNode$, () =>
        $createContentImageNode({ upload }),
      );
    }
  }

  const transferHandlers = useImageTransfer(insertImages);

  const translation: Translation = (key, defaultValue) => {
    if (key === "contentArea.editableMarkdown") return label;
    if (key === "toolbar.undo") return t("undo");
    if (key === "toolbar.redo") return t("redo");
    return defaultValue;
  };

  const [connectPlugin] = useState(() =>
    realmPlugin({
      init(realm) {
        realmRef.current = realm;
        realm.pub(addComposerChild$, ContentAttributes);
      },
    }),
  );

  return (
    <EditorProvider
      value={{ isDisabled, isInvalid, descriptionId, trackUpload, onReady }}
    >
      <div {...transferHandlers}>
        <MDXEditor
          ref={editorRef}
          className="markdown-editor"
          contentEditableClassName="markdown-content markdown-editor__content"
          markdown={initialValue}
          onChange={(value, isInitialNormalize) => {
            if (isInitialNormalize) normalizedRef.current = value;
            else
              onChange(value === normalizedRef.current ? initialValue : value);
          }}
          onBlur={onBlur}
          onError={onUnreadable}
          readOnly={isDisabled}
          suppressHtmlProcessing
          toMarkdownOptions={TO_MARKDOWN_OPTIONS}
          lexicalTheme={THEME}
          iconComponentFor={iconFor}
          translation={translation}
          plugins={[
            connectPlugin(),
            toolbarPlugin({
              toolbarContents: () => (
                <EditorToolbar onPickImages={insertImages} />
              ),
            }),
            headingsPlugin(),
            listsPlugin(),
            quotePlugin(),
            thematicBreakPlugin(),
            linkPlugin(),
            linkDialogPlugin({ LinkDialog }),
            codeBlockPlugin({ codeBlockEditorDescriptors: [codeBlockEditor] }),
            contentImagePlugin(),
            htmlAsTextPlugin(),
            skipEmptyBlocksPlugin(),
            markdownShortcutPlugin(),
          ]}
        />
      </div>
    </EditorProvider>
  );
}

function iconFor(name: IconKey) {
  return name === "undo" ? (
    <Undo aria-hidden className="rtl:-scale-x-100" />
  ) : (
    <Redo aria-hidden className="rtl:-scale-x-100" />
  );
}
