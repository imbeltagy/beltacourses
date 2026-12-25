"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ClientErrorCode } from "@repo/frontend/utils/api-client";
import { useCancelUpload } from "../../api/hooks/storage/cancel-upload-hook";
import { useStartUpload } from "../../api/hooks/storage/start-upload-hook";
import { useGetCurrentUser } from "../../api/hooks/users/get-current-user-hook";
import { VIDEO_MAX_BYTES, VIDEO_TYPES } from "../../configs/courses";
import { KEPT_FILE_MAX_BYTES } from "../../configs/uploads";
import type { UploadedVideo } from "../../types/api/storage";
import { localizeError } from "../../utils/localize-error";
import type { VideoValue } from "./types";
import type {
  ResumableUpload,
  UploadProgress,
} from "./upload/resumable-upload";
import {
  forgetUpload,
  isSameFile,
  type StoredUpload,
  storeUpload,
} from "./upload/stored-upload";
import { isUploadLocked, takeUploadLock } from "./upload/upload-lock";
import { useUnfinishedUpload } from "./use-unfinished-upload";

export type ActiveUpload = Omit<UploadProgress, "status"> & {
  file: File;
  /** `waiting`: the server has not said yet that it can start. */
  status: UploadProgress["status"] | "waiting";
};

type Running = {
  upload: StoredUpload;
  sender: ResumableUpload;
  release: () => void;
};

/** The server removed the upload, so there is nothing to go on with. */
const FINAL_ERRORS = [
  "UPLOAD_NOT_FOUND",
  "UPLOAD_SIZE_MISMATCH",
  "UNSUPPORTED_FILE_TYPE",
];

/** Uppy is loaded only when a video is sent. */
const loadSender = () =>
  import("./upload/resumable-upload").then((module) => module.ResumableUpload);

export function useVideoUpload({
  form,
  onUploaded,
  onUploadingChange,
}: {
  /** Which form the upload belongs to: it is offered again there. */
  form: string;
  onUploaded: (video: VideoValue) => void;
  onUploadingChange: (isUploading: boolean) => void;
}) {
  const t = useTranslations("courses.upload");
  const tErrors = useTranslations("errors");
  const { data: user } = useGetCurrentUser();
  const { mutateAsync: startUpload } = useStartUpload();
  const { mutate: cancelUpload } = useCancelUpload();
  const { unfinished, hide, lookAgain } = useUnfinishedUpload(user?.id, form);
  const [active, setActive] = useState<ActiveUpload>();
  const [refusal, setRefusal] = useState<string>();
  const [needsFile, setNeedsFile] = useState(false);
  const runningRef = useRef<Running>(undefined);
  // Raised when the person does something else, which makes a late answer worthless.
  const attemptRef = useRef(0);
  const canContinue =
    !!unfinished && !unfinished.isElsewhere && !unfinished.isExpired;
  const isUploading = !!active && active.status !== "failed";

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  useEffect(
    () => () => {
      attemptRef.current += 1;
      runningRef.current?.sender.leave();
      runningRef.current?.release();
      runningRef.current = undefined;
    },
    [],
  );

  function forget(id: string) {
    if (user) forgetUpload(user.id, form, id);
  }

  /** Lets go of what this tab is sending. The server still has it. */
  function close() {
    const running = runningRef.current;
    runningRef.current = undefined;
    running?.sender.discard();
    running?.release();
    if (running) forget(running.upload.id);
    return running?.upload.id;
  }

  function finish(video: UploadedVideo, file?: File) {
    forget(video.id);
    close();
    hide();
    setActive(undefined);
    setNeedsFile(false);
    onUploaded({ id: video.id, name: video.name, size: video.size, file });
  }

  /** Without a file, sends the one that this browser kept. */
  async function send(
    upload: StoredUpload,
    { file, isNew }: { file?: File; isNew?: boolean },
  ) {
    const attempt = ++attemptRef.current;
    const [release, Sender] = await Promise.all([
      takeUploadLock(upload.id),
      // The code may not load without a connection.
      loadSender().catch(() => undefined),
    ]);
    if (attempt !== attemptRef.current) {
      release?.();
      return;
    }
    if (!release) {
      lookAgain();
      return;
    }
    if (!Sender) {
      release();
      failToLoad(upload, { file, isNew });
      return;
    }

    let sent = file;
    const sender = new Sender(
      upload,
      {
        onProgress: (progress) => {
          if (!sent) return;
          setActive({ file: sent, ...progress });
          if (progress.error && FINAL_ERRORS.includes(progress.error)) close();
        },
        onDone: (video) => finish(video, sent),
      },
      { keepsFile: isNew || !file },
    );
    runningRef.current = { upload, sender, release };

    sent ??= await sender.restore();
    if (attempt !== attemptRef.current) return;
    if (!sent) {
      runningRef.current = undefined;
      sender.discard();
      release();
      setNeedsFile(true);
      return;
    }
    setNeedsFile(false);
    hide();
    setActive({ file: sent, status: "waiting", loaded: 0 });
    sender.start(sent);
  }

  function failToLoad(
    upload: StoredUpload,
    { file, isNew }: { file?: File; isNew?: boolean },
  ) {
    const error = ClientErrorCode.NETWORK_ERROR;
    if (!file || !isNew) {
      setRefusal(localizeError(tErrors, error, "uploadFile"));
      return;
    }
    // "Try again" starts a new one.
    forget(upload.id);
    cancelUpload(upload.id);
    setActive({ file, status: "failed", loaded: 0, error });
  }

  /** Another tab may have gone on with the unfinished upload since this one looked. */
  async function isTaken(): Promise<boolean> {
    if (!canContinue || !(await isUploadLocked(unfinished.upload.id))) {
      return false;
    }
    lookAgain();
    return true;
  }

  async function start(file: File) {
    if (!VIDEO_TYPES.includes(file.type) || file.size > VIDEO_MAX_BYTES) {
      setRefusal(t("videoRules"));
      return;
    }

    if (canContinue && isSameFile(unfinished.upload, file)) {
      await send(unfinished.upload, { file });
      return;
    }

    if (await isTaken()) return;
    cancel();
    const attempt = attemptRef.current;
    setActive({ file, status: "waiting", loaded: 0 });
    const result = await startUpload({ name: file.name, size: file.size });
    if (attempt !== attemptRef.current) {
      if (result.success) cancelUpload(result.data.id);
      return;
    }
    if (!result.success) {
      setActive({ file, status: "failed", loaded: 0, error: result.error });
      return;
    }

    const upload = {
      ...result.data,
      name: file.name,
      size: file.size,
      last_modified: file.lastModified,
    };
    if (user) storeUpload(user.id, form, upload);
    await send(upload, { file, isNew: true });
  }

  /** Removes the upload here and on the server, also one that was not finished before. */
  function cancel() {
    attemptRef.current += 1;
    const id = close() ?? (canContinue ? unfinished.upload.id : undefined);
    if (id) {
      forget(id);
      cancelUpload(id);
    }
    hide();
    setActive(undefined);
    setNeedsFile(false);
    setRefusal(undefined);
  }

  async function discardUnfinished() {
    if (!(await isTaken())) cancel();
  }

  function resumeUnfinished() {
    if (!unfinished) return;
    setRefusal(undefined);
    if (unfinished.isFinished) finish(unfinished.upload);
    else if (unfinished.upload.size > KEPT_FILE_MAX_BYTES) setNeedsFile(true);
    else void send(unfinished.upload, {});
  }

  function pickAgain(file: File) {
    if (!unfinished) return;
    if (!isSameFile(unfinished.upload, file)) {
      setRefusal(t("otherFile", { name: unfinished.upload.name }));
      return;
    }
    setRefusal(undefined);
    void send(unfinished.upload, { file });
  }

  function retry() {
    if (runningRef.current) runningRef.current.sender.resume();
    else if (active) void start(active.file);
  }

  return {
    active,
    unfinished: active ? undefined : unfinished,
    canContinue,
    needsFile,
    refusal,
    start,
    cancel,
    retry,
    pause: () => runningRef.current?.sender.pause(),
    resume: () => runningRef.current?.sender.resume(),
    resumeUnfinished,
    discardUnfinished,
    pickAgain,
  };
}
