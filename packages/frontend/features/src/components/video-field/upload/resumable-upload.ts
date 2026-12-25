import AwsS3 from "@uppy/aws-s3";
import Uppy, { type Body, type Meta } from "@uppy/core";
import GoldenRetriever from "@uppy/golden-retriever";
import { ClientErrorCode } from "@repo/frontend/utils/api-client";
import {
  KEPT_FILE_MAX_BYTES,
  NETWORK_RETRIES_MAX,
  NETWORK_RETRY_MS,
  PROGRESS_EVERY_MS,
  RESTORE_TIMEOUT_MS,
  UPLOAD_IDLE_MS,
} from "../../../configs/uploads";
import type { UploadedVideo } from "../../../types/api/storage";
import { SpeedMeter } from "./speed-meter";
import type { StoredUpload } from "./stored-upload";
import { UploadRequests } from "./upload-requests";

export type UploadProgress = {
  status: "uploading" | "paused" | "offline" | "finishing" | "failed";
  loaded: number;
  /** Bytes per second. */
  speed?: number;
  /** Only when it failed: a code for `localizeError`. */
  error?: string;
};

/** Sends one file to the upload service with Uppy. It knows nothing about React. */
export class ResumableUpload {
  private readonly uppy: Uppy<Meta, Body>;
  private readonly requests: UploadRequests;
  private readonly retriever?: GoldenRetriever<Meta, Body>;
  private readonly meter = new SpeedMeter();
  private progress: UploadProgress = { status: "uploading", loaded: 0 };
  private fileId = "";
  private reportedAt = 0;
  /** Uppy gave up on the file, so it must start it again instead of going on. */
  private hasStopped = false;

  private isClosed = false;
  /** Tells a connection that broke from one that never worked, such as a blocked bucket. */
  private hasSent = false;
  private networkRetries = 0;
  private networkTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly upload: StoredUpload,
    private readonly listeners: {
      onProgress: (progress: UploadProgress) => void;
      onDone: (video: UploadedVideo) => void;
    },
    /** Whether the browser should keep a small file, to go on without asking for it. */
    { keepsFile }: { keepsFile: boolean },
  ) {
    this.uppy = new Uppy<Meta, Body>({ id: `video-${upload.id}` });
    this.requests = new UploadRequests(upload, upload.size, {
      onFinishing: () => this.report({ status: "finishing" }),
      onDone: listeners.onDone,
    });
    this.uppy.use(AwsS3<Meta, Body>, {
      shouldUseMultipart: true,
      getChunkSize: () => upload.part_size,
      signRequest: this.requests.sign,
      // Leaves connections for the rest of the page on HTTP/1.1.
      limit: 4,
    });
    if (keepsFile && upload.size <= KEPT_FILE_MAX_BYTES) {
      this.uppy.use(GoldenRetriever<Meta, Body>, { expires: UPLOAD_IDLE_MS });
      this.retriever = this.uppy.getPlugin("GoldenRetriever") as
        | GoldenRetriever<Meta, Body>
        | undefined;
    }

    this.uppy.on("upload-progress", (_, { bytesUploaded }) =>
      this.onBytes(bytesUploaded || 0),
    );
    this.uppy.on("s3-multipart:part-uploaded", (_, { PartNumber, ETag }) => {
      this.hasSent = true;
      this.networkRetries = 0;
      this.requests.addSentPart({ part_number: PartNumber, etag: ETag });
    });
    this.uppy.on("upload-error", (_, error) => this.onError(error));
    window.addEventListener("offline", this.onOffline);
    window.addEventListener("online", this.onOnline);
  }

  /** The file this browser kept from before the page was closed, if it did. */
  async restore(): Promise<File | undefined> {
    if (!this.retriever) return undefined;

    await new Promise<void>((resolve) => {
      this.uppy.on("restored", () => resolve());
      setTimeout(resolve, RESTORE_TIMEOUT_MS);
    });
    const [file] = this.uppy.getFiles();
    if (!file?.data) return undefined;

    this.fileId = file.id;
    return file.data as File;
  }

  /** Sends the parts that did not arrive yet. */
  start(file: File) {
    this.fileId ||= this.uppy.addFile({
      name: file.name,
      type: file.type,
      data: file,
    });
    // The upload service started the upload already.
    this.uppy.setFileState(this.fileId, {
      s3Multipart: { uploadId: this.upload.id, key: this.upload.id },
    });
    this.run();
  }

  pause() {
    this.report({ status: "paused" });
    this.setPaused(true);
  }

  resume() {
    clearTimeout(this.networkTimer);
    if (!navigator.onLine) {
      this.report({ status: "offline" });
      return;
    }
    this.meter.reset();
    this.report({ status: "uploading", error: undefined });
    if (this.hasStopped) this.run();
    else this.setPaused(false);
  }

  /** Forgets the file. What arrived stays on the server until it is cancelled there. */
  discard() {
    this.stopListening();
    this.uppy.destroy();
  }

  /** Stops, and keeps what is needed to go on later. */
  leave() {
    this.requests.recordNow();
    this.stopListening();
    // First, or it would forget the file with the others.
    if (this.retriever) this.uppy.removePlugin(this.retriever);
    this.uppy.destroy();
  }

  private stopListening() {
    this.requests.stop();
    clearTimeout(this.networkTimer);
    window.removeEventListener("offline", this.onOffline);
    window.removeEventListener("online", this.onOnline);
    this.isClosed = true;
  }

  private run() {
    this.hasStopped = false;
    // What was running before a reload is not running now.
    this.uppy.setState({ currentUploads: {} });
    // Failures arrive as `upload-error`.
    this.uppy.retryUpload(this.fileId)?.catch(() => undefined);
  }

  private setPaused(isPaused: boolean) {
    if (!!this.uppy.getFile(this.fileId)?.isPaused === isPaused) return;
    this.uppy.pauseResume(this.fileId);
  }

  private onBytes(loaded: number) {
    this.meter.add(loaded);
    this.progress.loaded = loaded;
    if (this.progress.status !== "uploading") return;
    if (Date.now() - this.reportedAt < PROGRESS_EVERY_MS) return;
    this.report({ speed: this.meter.speed });
  }

  private onError(error: object) {
    this.hasStopped = true;
    const code = "code" in error ? String(error.code) : "UNKNOWN";
    if (!navigator.onLine) {
      this.report({ status: "offline" });
      return;
    }
    // The first is the plugin's own code for a request that got no answer.
    const isNetwork =
      code === "NETWORK" || code === ClientErrorCode.NETWORK_ERROR;
    if (isNetwork && this.canWaitForNetwork()) return;

    this.report({
      status: "failed",
      error: isNetwork ? ClientErrorCode.NETWORK_ERROR : code,
    });
  }

  /** The browser may say it is online while nothing gets through. */
  private canWaitForNetwork(): boolean {
    if (!this.hasSent || this.networkRetries >= NETWORK_RETRIES_MAX) {
      this.networkRetries = 0;
      return false;
    }
    this.networkRetries += 1;
    this.report({ status: "offline" });
    this.networkTimer = setTimeout(() => this.resume(), NETWORK_RETRY_MS);
    return true;
  }

  private onOffline = () => {
    const { status, error } = this.progress;
    const lostNetwork =
      status === "failed" && error === ClientErrorCode.NETWORK_ERROR;
    if (status !== "uploading" && !lostNetwork) return;

    this.report({ status: "offline", error: undefined });
    if (!this.hasStopped) this.setPaused(true);
  };

  private onOnline = () => {
    if (this.progress.status === "offline") this.resume();
  };

  private report(change: Partial<UploadProgress>) {
    if (this.isClosed) return;
    this.progress = { ...this.progress, ...change };
    this.reportedAt = Date.now();
    this.listeners.onProgress(this.progress);
  }
}
