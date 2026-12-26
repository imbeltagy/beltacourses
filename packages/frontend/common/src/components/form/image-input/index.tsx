"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Image as ImageIcon, X } from "lucide-react";
import { Button, Label, Spinner } from "../../../ui";
import { cn } from "../../../utils";
import { IMAGE_TYPES, isAcceptedImage } from "../../../utils/image-file";

/** An image the API already has. */
export type SavedImage = { id: string; url: string };

/** A square that takes one image, by dropping or browsing, and shows it. */
export function ImageInput({
  label,
  image,
  onSelect,
  onClear,
  isUploading = false,
  errorMessage,
  inputRef,
  onBlur,
}: {
  label: string;
  image: File | SavedImage | null | undefined;
  /** Gets only a file of an accepted type and size. */
  onSelect: (file: File) => void;
  onClear: () => void;
  isUploading?: boolean;
  errorMessage?: string;
  inputRef?: React.RefCallback<HTMLInputElement>;
  onBlur?: () => void;
}) {
  const t = useTranslations("imageInput");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);
  /** The image shown when a file was refused: the message ends when the image changes. */
  const [refusal, setRefusal] = useState<{ image: typeof image }>();
  const isRefused = !!refusal && refusal.image === image;
  const message = isRefused ? t("rules") : errorMessage;

  function select(file: File | undefined) {
    if (!file) return;

    const isAccepted = isAcceptedImage(file);
    setRefusal(isAccepted ? undefined : { image });
    if (isAccepted) onSelect(file);
  }

  function clear() {
    setRefusal(undefined);
    onClear();
    input.current?.focus();
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Label id={`${id}-label`} htmlFor={id} isInvalid={!!message}>
        {label}
      </Label>

      <div
        className="relative"
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          select(event.dataTransfer.files[0]);
        }}
      >
        <label
          className={cn(
            "bg-secondary border-muted-foreground has-focus-visible:ring-focus relative flex size-40 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed p-3 text-center text-xs has-focus-visible:ring-2",
            image && "border-border border-solid p-0",
            isOver && "border-accent bg-primary-tint",
            message && "border-danger",
          )}
        >
          <input
            ref={(node) => {
              input.current = node;
              inputRef?.(node);
            }}
            id={id}
            type="file"
            className="sr-only"
            accept={IMAGE_TYPES.join(",")}
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-message`}
            aria-invalid={!!message}
            onBlur={onBlur}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // The same file can be picked again after it was cleared.
              event.target.value = "";
              select(file);
            }}
          />
          {image ? (
            <Preview image={image} />
          ) : (
            <>
              <ImageIcon
                aria-hidden
                className={cn("size-6", message ? "text-danger" : "text-muted")}
              />
              <span className="font-medium">{t("placeholder")}</span>
            </>
          )}
          {isUploading && (
            <span className="bg-card/70 absolute inset-0 flex items-center justify-center">
              <Spinner aria-label={t("uploading")} />
            </span>
          )}
        </label>

        {image && (
          <Button
            variant="outline"
            isIconOnly
            aria-label={t("clear", { label })}
            className="absolute end-2 top-2 size-7 min-w-0 rounded-full"
            onPress={clear}
          >
            <X aria-hidden className="size-4" />
          </Button>
        )}
      </div>

      <p
        id={`${id}-message`}
        className={cn("text-xs", message ? "text-danger" : "text-muted")}
        role={message ? "alert" : undefined}
      >
        {message ?? t("hint")}
      </p>
    </div>
  );
}

const PREVIEW = "size-full object-contain";

function Preview({ image }: { image: File | SavedImage }) {
  if (image instanceof File) return <FilePreview file={image} />;

  return <img src={image.url} alt="" className={PREVIEW} />;
}

function FilePreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return <img ref={image} alt="" className={PREVIEW} />;
}
