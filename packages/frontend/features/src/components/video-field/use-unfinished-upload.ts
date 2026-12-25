"use client";

import { useEffect, useState } from "react";
import { useGetUpload } from "../../api/hooks/storage/get-upload-hook";
import { errorCode } from "../../utils/action-error";
import {
  forgetUpload,
  readStoredUpload,
  type StoredUpload,
} from "./upload/stored-upload";
import { isUploadLocked, waitForUploadLock } from "./upload/upload-lock";

/** The upload of this form that was not finished when the page was left. */
export function useUnfinishedUpload(userId: string | undefined, form: string) {
  const [found, setFound] = useState<{
    upload: StoredUpload;
    isElsewhere: boolean;
  }>();
  const [looks, setLooks] = useState(0);
  const { data, error, isPending } = useGetUpload(
    found && !found.isElsewhere ? found.upload.id : undefined,
  );
  const isExpired = !!error && errorCode(error) === "UPLOAD_NOT_FOUND";

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();

    async function look(owner: string) {
      const upload = readStoredUpload(owner, form);
      if (!upload) {
        setFound(undefined);
        return;
      }
      const isElsewhere = await isUploadLocked(upload.id);
      if (controller.signal.aborted) return;
      setFound({ upload, isElsewhere });
      if (!isElsewhere) return;

      await waitForUploadLock(upload.id, controller.signal);
      await look(owner);
    }
    // Rejects only when the page is left.
    look(userId).catch(() => undefined);

    return () => controller.abort();
  }, [userId, form, looks]);

  const expiredId = isExpired ? found?.upload.id : undefined;
  useEffect(() => {
    if (userId && expiredId) forgetUpload(userId, form, expiredId);
  }, [userId, form, expiredId]);

  return {
    unfinished:
      found && (found.isElsewhere || !isPending)
        ? {
            ...found,
            isExpired,
            isFinished: data?.status === "ready",
            loaded: Math.min(
              (data?.uploaded_parts.length ?? 0) * found.upload.part_size,
              found.upload.size,
            ),
          }
        : undefined,
    hide: () => setFound(undefined),
    /** For when another tab may have taken the upload since. */
    lookAgain: () => setLooks((count) => count + 1),
  };
}
