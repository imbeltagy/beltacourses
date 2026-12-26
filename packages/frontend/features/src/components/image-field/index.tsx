"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import {
  ImageInput,
  type SavedImage,
} from "@repo/frontend/components/form/image-input";
import { useImageUpload } from "./use-image-upload";

/** An image that is uploaded as soon as it is picked. */
export function ImageField({
  label,
  value,
  onChange,
  onUploadingChange,
  errorMessage,
}: {
  label: string;
  value: SavedImage | null;
  onChange: (value: SavedImage | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
  errorMessage?: string;
}) {
  const t = useTranslations("courses.upload");
  const { pending, isUploading, upload, discard } = useImageUpload(
    onChange,
    onUploadingChange,
  );

  return (
    <div className="flex flex-col items-start gap-2">
      <ImageInput
        label={label}
        image={pending?.file ?? value}
        isUploading={isUploading}
        errorMessage={pending ? pending.error : errorMessage}
        onSelect={(file) => void upload(file)}
        onClear={() => {
          // A failed or running replacement is dropped first; the saved image stays.
          if (pending) discard();
          else onChange(null);
        }}
      />
      {pending?.error && (
        <Button size="sm" onPress={() => void upload(pending.file)}>
          {t("tryAgain")}
        </Button>
      )}
    </div>
  );
}
