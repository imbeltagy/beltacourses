import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, Spinner } from "../../ui";
import { cn } from "../../utils";
import { FormInput } from "../form/form-input";
import type { ContentImageNode, LexicalEditor } from "./content-image-node";
import { useEditorContext } from "./editor-context";
import { FieldDialog } from "./field-dialog";
import type { ImageUpload } from "./image-upload";

type ImageBlockProps = {
  editor: LexicalEditor;
  node: ContentImageNode;
  src: string;
  alt: string;
  upload?: ImageUpload;
};

export function ImageBlock({ upload, ...props }: ImageBlockProps) {
  if (upload && !props.src) return <PendingImage upload={upload} {...props} />;

  // A copy of an image that was still uploading has neither a URL nor its upload.
  return props.src ? <UploadedImage {...props} /> : null;
}

function PendingImage({
  editor,
  node,
  upload,
}: Omit<ImageBlockProps, "upload"> & { upload: ImageUpload }) {
  const t = useTranslations("markdownEditor.image");
  const tCommon = useTranslations("common");
  const { trackUpload } = useEditorContext();
  const status = useSyncExternalStore(
    upload.subscribe,
    upload.getStatus,
    upload.getStatus,
  );
  const isFailed = status === "failed";
  const name = upload.file.name;

  useEffect(() => {
    if (status === "uploading") return trackUpload();
    if (status === "failed") return undefined;
    // Marks the node as changed, so the text is exported again, now with the URL. Not a step of its own for undo.
    editor.update(() => void node.getWritable(), {
      discrete: true,
      tag: "history-merge",
    });
    return undefined;
  }, [status, trackUpload, editor, node]);

  return (
    <div
      role={isFailed ? "alert" : "status"}
      contentEditable={false}
      className={cn(
        "flex min-h-54 flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center text-sm font-medium select-none",
        isFailed ? "border-danger" : "bg-surface-secondary border-transparent",
      )}
    >
      {isFailed ? (
        <TriangleAlert aria-hidden className="text-danger size-6" />
      ) : (
        <Spinner aria-hidden color="accent" size="md" />
      )}
      <span className="wrap-anywhere">
        {t(isFailed ? "failed" : "uploading", { name: `\u2068${name}\u2069` })}
      </span>
      <div className="flex flex-wrap justify-center gap-2">
        {isFailed && (
          <Button variant="outline" size="sm" onPress={upload.retry}>
            <RotateCcw aria-hidden />
            {tCommon("tryAgain")}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onPress={() => removeNode(editor, node)}
        >
          {isFailed ? t("remove") : tCommon("cancel")}
        </Button>
      </div>
    </div>
  );
}

function UploadedImage({
  editor,
  node,
  src,
  alt,
}: Omit<ImageBlockProps, "upload">) {
  const t = useTranslations("markdownEditor.image");
  const { isDisabled } = useEditorContext();
  const [isEditingAlt, setIsEditingAlt] = useState(false);
  const isSelected = useIsSelected(editor, node);

  return (
    <span
      contentEditable={false}
      className="group/image relative block w-fit max-w-full select-none"
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={cn("min-h-8 min-w-8", isSelected && "ring-accent ring-2")}
      />
      {!isDisabled && (
        <span className="absolute inset-x-2 top-2 flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            className={HOVER_ONLY}
            onPress={() => removeNode(editor, node)}
          >
            {t("remove")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            // An image without a description keeps the button in sight.
            className={alt ? HOVER_ONLY : undefined}
            onPress={() => setIsEditingAlt(true)}
          >
            {alt ? t("editAlt") : t("addAlt")}
          </Button>
        </span>
      )}
      {isEditingAlt && (
        <FieldDialog
          title={t("altTitle")}
          initialValues={{ alt }}
          onClose={() => setIsEditingAlt(false)}
          onSave={(values) => {
            editor.update(() => node.setAltText(values.alt.trim()));
            setIsEditingAlt(false);
          }}
        >
          {(values, setValue) => (
            <FormInput
              label={t("altLabel")}
              helperText={t("altHelper")}
              value={values.alt}
              onChange={(value) => setValue("alt", value)}
              dir="auto"
            />
          )}
        </FieldDialog>
      )}
    </span>
  );
}

/** The keyboard can select an image as a whole, for example before Backspace deletes it. */
function useIsSelected(editor: LexicalEditor, node: ContentImageNode) {
  const isSelected = () =>
    editor.getEditorState().read(() => node.isSelected());

  return useSyncExternalStore(
    useCallback(
      (onChange) => editor.registerUpdateListener(onChange),
      [editor],
    ),
    isSelected,
    isSelected,
  );
}

const HOVER_ONLY =
  "opacity-0 transition-opacity group-hover/image:opacity-100 group-focus-within/image:opacity-100 pointer-coarse:opacity-100";

function removeNode(editor: LexicalEditor, node: ContentImageNode) {
  editor.update(() => {
    node.selectNext();
    node.remove();
  });
  editor.focus();
}
