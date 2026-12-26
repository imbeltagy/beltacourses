"use client";

import { useState } from "react";
import { cn } from "@repo/frontend/utils";

/** A box that takes one file, by dropping it or by choosing it. */
export function FileDrop({
  accept,
  onFile,
  isInvalid,
  children,
}: {
  accept: string[];
  onFile: (file: File) => void;
  isInvalid?: boolean;
  children: React.ReactNode;
}) {
  const [isOver, setIsOver] = useState(false);

  return (
    <label
      className={cn(
        "has-focus-visible:ring-focus flex cursor-pointer flex-col items-center gap-2 bg-secondary border-muted-foreground rounded-2xl border border-dashed p-6 text-center text-sm has-focus-visible:ring-2",
        isInvalid && "border-danger",
        isOver && "border-accent bg-accent/5",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
    >
      <input
        type="file"
        className="sr-only"
        accept={accept.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file can be picked again after a failure.
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      {children}
    </label>
  );
}
