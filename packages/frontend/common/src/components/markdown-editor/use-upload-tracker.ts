import { useCallback, useEffect, useRef, useState } from "react";

/** Counts the images that are uploading, and tells the parent when the first starts and the last ends. */
export function useUploadTracker(
  onUploadingChange?: (isUploading: boolean) => void,
) {
  const [count, setCount] = useState(0);
  const onUploadingChangeRef = useRef(onUploadingChange);
  const isUploading = count > 0;

  useEffect(() => {
    onUploadingChangeRef.current = onUploadingChange;
  }, [onUploadingChange]);

  useEffect(() => {
    if (!isUploading) return;

    onUploadingChangeRef.current?.(true);
    return () => onUploadingChangeRef.current?.(false);
  }, [isUploading]);

  const trackUpload = useCallback(() => {
    setCount((current) => current + 1);
    return () => setCount((current) => current - 1);
  }, []);

  return { isUploading, trackUpload };
}
