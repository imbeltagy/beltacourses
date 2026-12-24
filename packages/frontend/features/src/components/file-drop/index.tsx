"use client";

import { useState } from "react";
import { cn } from "@repo/frontend/utils";

/** A box that takes one file, by dropping it or by choosing it. */
export function FileDrop({
  accept,
  onFile,
  isDisabled,
  isInvalid,
  className,
  children,
}: {
  accept: string[];
  onFile: (file: File) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [isOver, setIsOver] = useState(false);

  return (
    <label
      className={cn(
        "has-focus-visible:ring-focus flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center text-sm has-focus-visible:ring-2",
        isInvalid && "border-danger",
        isOver && "border-accent bg-accent/5",
        isDisabled && "pointer-events-none opacity-50",
        className,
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
        if (file && !isDisabled) onFile(file);
      }}
    >
      <input
        type="file"
        className="sr-only"
        accept={accept.join(",")}
        disabled={isDisabled}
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
