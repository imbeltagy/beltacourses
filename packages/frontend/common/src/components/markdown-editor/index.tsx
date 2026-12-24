"use client";

import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Label, Tabs, TextArea } from "../../ui";
import { cn } from "../../utils";
import { MarkdownView } from "../markdown-view";
import type { UploadImage } from "./image-upload";
import { useEditorValue } from "./use-editor-value";
import { useUploadTracker } from "./use-upload-tracker";
import "./markdown-editor.css";

const FormattedEditor = dynamic(() => import("./formatted-editor"), {
  ssr: false,
});

type Mode = "text" | "markdown";

export type MarkdownEditorHandle = { focus: () => void };

export type MarkdownEditorProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Stores one image and gives its public URL. A rejection shows "Try again" in the text. */
  onUploadImage: UploadImage;
  /** `true` while at least one image is uploading. Saving must wait: the value has no trace of that image yet. */
  onUploadingChange?: (isUploading: boolean) => void;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  disabled?: boolean;
  /** Shows a counter of the Markdown characters. It does not cut the text: the form's schema refuses it. */
  maxLength?: number;
  className?: string;
  ref?: Ref<MarkdownEditorHandle>;
};

export function MarkdownEditor({
  label,
  value,
  onChange,
  onBlur,
  onUploadImage,
  onUploadingChange,
  helperText,
  errorMessage,
  disabled = false,
  maxLength,
  className,
  ref,
}: MarkdownEditorProps) {
  const t = useTranslations("markdownEditor");
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const [selectedMode, setSelectedMode] = useState<Mode>("text");
  const [unreadableRevision, setUnreadableRevision] = useState<number>();
  const [readyRevision, setReadyRevision] = useState<number>();
  const { revision, initialValue, change, restart } = useEditorValue(
    value,
    onChange,
  );
  const { isUploading, trackUpload } = useUploadTracker(onUploadingChange);
  const formattedRef = useRef<MarkdownEditorHandle>(null);
  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const isReady = readyRevision === revision;
  const isUnreadable = unreadableRevision === revision;
  const mode = isUnreadable ? "markdown" : selectedMode;
  const message = errorMessage || (isUnreadable ? t("unreadable") : helperText);

  function focus() {
    (mode === "text" ? formattedRef : sourceRef).current?.focus();
  }

  useImperativeHandle(ref, () => ({ focus }));

  function selectMode(next: Mode) {
    if (next === mode) return;
    if (next === "text") restart();
    setSelectedMode(next);
  }

  return (
    <Tabs
      className={cn("w-full gap-2", className)}
      selectedKey={mode}
      onSelectionChange={(key) => selectMode(key as Mode)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* The formatted text is not a form control, so the label cannot point to it. */}
        <Label
          id={labelId}
          isInvalid={!!errorMessage}
          isDisabled={disabled}
          onClick={focus}
        >
          {label}
        </Label>
        <Tabs.ListContainer className="w-fit">
          <Tabs.List aria-label={t("mode", { label })}>
            <Tabs.Tab id="text">
              {t("text")}
              <Tabs.Indicator />
            </Tabs.Tab>
            {/* An image that is still uploading exists only in the formatted text. */}
            <Tabs.Tab id="markdown" isDisabled={isUploading}>
              {t("markdown")}
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </div>

      <Tabs.Panel id="text" className="p-0">
        {!isReady && <LoadingEditor value={initialValue} />}
        <div className={isReady ? undefined : "hidden"}>
          <FormattedEditor
            key={revision}
            handleRef={formattedRef}
            initialValue={initialValue}
            onChange={change}
            onBlur={onBlur}
            onReady={() => setReadyRevision(revision)}
            onUnreadable={() => setUnreadableRevision(revision)}
            onUploadImage={onUploadImage}
            trackUpload={trackUpload}
            label={label}
            descriptionId={message ? messageId : undefined}
            isDisabled={disabled}
            isInvalid={!!errorMessage}
          />
        </div>
      </Tabs.Panel>

      <Tabs.Panel id="markdown" className="p-0">
        <TextArea
          ref={sourceRef}
          fullWidth
          value={value}
          onChange={(event) => change(event.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={message ? messageId : undefined}
          aria-invalid={!!errorMessage}
          spellCheck={false}
          className="markdown-editor__source"
        />
      </Tabs.Panel>

      {(message || maxLength) && (
        <div className="flex justify-between gap-4 ps-2 text-xs">
          <p
            id={messageId}
            className={errorMessage ? "text-danger" : "text-muted"}
          >
            {message}
          </p>
          {maxLength && (
            <p
              dir="ltr"
              className={cn(
                "shrink-0 tabular-nums",
                value.length > maxLength ? "text-danger" : "text-muted",
              )}
            >
              {t("length", { length: value.length, max: maxLength })}
            </p>
          )}
        </div>
      )}
    </Tabs>
  );
}

/** Shows the text at its final height while the editor's code loads. */
function LoadingEditor({ value }: { value: string }) {
  return (
    <div className="markdown-editor" aria-busy>
      <div className="markdown-editor__toolbar-placeholder" />
      <MarkdownView className="markdown-editor__content">{value}</MarkdownView>
    </div>
  );
}
