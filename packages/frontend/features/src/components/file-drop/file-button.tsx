"use client";

import { useRef } from "react";
import { Button } from "@repo/frontend/ui";

/** A button that opens the file dialog. */
export function FileButton({
  accept,
  onFile,
  children,
}: {
  accept: string[];
  onFile: (file: File) => void;
  children: React.ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onPress={() => inputRef.current?.click()}
      >
        {children}
      </Button>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={accept.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
