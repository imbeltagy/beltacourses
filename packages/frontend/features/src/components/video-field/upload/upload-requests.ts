import type { AwsS3Options } from "@uppy/aws-s3";
import type { Body, Meta } from "@uppy/core";
import { ClientErrorCode } from "@repo/frontend/utils/api-client";
import { completeUploadAction } from "../../../api/actions/storage/complete-upload-action";
import { getUploadAction } from "../../../api/actions/storage/get-upload-action";
import { recordPartsAction } from "../../../api/actions/storage/record-parts-action";
import { signPartsAction } from "../../../api/actions/storage/sign-parts-action";
import {
  PARTS_PER_REQUEST,
  PART_URL_REUSE_MS,
  RECORD_PARTS_EVERY_MS,
  UPLOAD_RETRY_DELAYS_MS,
} from "../../../configs/uploads";
import type { DataResult } from "../../../types/action";
import type {
  SentPart,
  StartedUpload,
  UploadedVideo,
} from "../../../types/api/storage";
import { UploadError } from "./upload-error";

type SignRequest = Extract<
  AwsS3Options<Meta, Body>,
  { signRequest: unknown }
>["signRequest"];

/** Worth another try without asking the person. */
const PASSING_ERRORS: string[] = [
  ClientErrorCode.NETWORK_ERROR,
  ClientErrorCode.INVALID_ERROR_RESPONSE,
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
  "TOO_MANY_REQUESTS",
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const backOnline = () =>
  new Promise<void>((resolve) => {
    if (navigator.onLine) resolve();
    else window.addEventListener("online", () => resolve(), { once: true });
  });

/**
 * The plugin wants signed S3 URLs for every step. The upload service does all steps but the
 * parts itself, so those are done here, and the plugin reads the answer S3 would give.
 */
const answerAsS3 = (xml: string) => ({
  url: `data:application/xml,${encodeURIComponent(xml)}`,
});

/** What Uppy asks for one upload, answered with the upload service. */
export class UploadRequests {
  private readonly partCount: number;
  private urls = new Map<number, { url: Promise<string>; at: number }>();
  private arrived = new Set<number>();
  private unrecorded: SentPart[] = [];
  private recording: Promise<void> = Promise.resolve();
  private recordTimer?: ReturnType<typeof setTimeout>;
  private isStopped = false;

  constructor(
    private readonly upload: StartedUpload,
    size: number,
    private readonly listeners: {
      onFinishing: () => void;
      onDone: (video: UploadedVideo) => void;
    },
  ) {
    this.partCount = Math.ceil(size / upload.part_size);
  }

  readonly sign: SignRequest = async (request) => {
    if (request.method === "GET") return answerAsS3(await this.listParts());
    if ("partNumber" in request) {
      return { url: await this.getPartUrl(request.partNumber) };
    }
    if (request.method === "POST") return answerAsS3(await this.complete());
    // Uppy aborts when it is closed too. Only the person's "Cancel" removes what arrived.
    return answerAsS3("<Ignored/>");
  };

  addSentPart(part: SentPart) {
    this.arrived.add(part.part_number);
    this.unrecorded.push(part);
    this.recordTimer ??= setTimeout(
      // What fails stays in the list, and is sent before the next step that needs it.
      () => this.recordNow(),
      RECORD_PARTS_EVERY_MS,
    );
  }

  recordNow() {
    void this.recordParts().catch(() => undefined);
  }

  stop() {
    clearTimeout(this.recordTimer);
    this.isStopped = true;
  }

  private async listParts() {
    await this.recordParts();
    this.urls.clear();
    const { status, uploaded_parts } = await this.request(() =>
      getUploadAction(this.upload.id),
    );
    // Finished by a call whose answer was lost.
    const parts =
      status === "ready"
        ? Array.from({ length: this.partCount }, (_, index) => index + 1)
        : uploaded_parts;
    this.arrived = new Set(parts);

    return `<ListPartsResult>${parts
      .map(
        (part) =>
          `<Part><PartNumber>${part}</PartNumber><ETag>recorded</ETag></Part>`,
      )
      .join("")}</ListPartsResult>`;
  }

  /** Asks for several at once, so a large file does not need a request for each part. */
  private getPartUrl(partNumber: number): Promise<string> {
    const known = this.urls.get(partNumber);
    if (known && Date.now() - known.at < PART_URL_REUSE_MS) return known.url;

    const numbers = [partNumber];
    for (
      let next = partNumber + 1;
      next <= this.partCount && numbers.length < PARTS_PER_REQUEST;
      next += 1
    ) {
      if (!this.arrived.has(next)) numbers.push(next);
    }

    const signed = this.request(() => signPartsAction(this.upload.id, numbers));
    for (const number of numbers) {
      const url = signed.then(
        (parts) =>
          parts.find(({ part_number }) => part_number === number)?.url ?? "",
      );
      // Handled by who asks for it. A failed one is asked for again.
      url.catch(() => this.urls.delete(number));
      this.urls.set(number, { url, at: Date.now() });
    }
    return (this.urls.get(partNumber) as { url: Promise<string> }).url;
  }

  private async complete() {
    this.listeners.onFinishing();
    await this.recordParts();
    const video = await this.request(() =>
      completeUploadAction(this.upload.id),
    );
    if (!this.isStopped) this.listeners.onDone(video);
    return "<CompleteMultipartUploadResult><Key>done</Key></CompleteMultipartUploadResult>";
  }

  /** One request at a time. */
  private recordParts(): Promise<void> {
    clearTimeout(this.recordTimer);
    this.recordTimer = undefined;

    const send = async () => {
      while (this.unrecorded.length > 0) {
        const parts = this.unrecorded.slice(0, PARTS_PER_REQUEST);
        await this.request(() => recordPartsAction(this.upload.id, parts));
        this.unrecorded = this.unrecorded.filter(
          (part) => !parts.includes(part),
        );
      }
    };
    this.recording = this.recording.then(send, send);
    return this.recording;
  }

  private async request<T>(action: () => Promise<DataResult<T>>): Promise<T> {
    for (let attempt = 0; ; attempt += 1) {
      const result = await action();
      if (result.success) return result.data;

      const delay = UPLOAD_RETRY_DELAYS_MS[attempt];
      if (
        this.isStopped ||
        delay === undefined ||
        !PASSING_ERRORS.includes(result.error)
      ) {
        throw new UploadError(result.error);
      }
      await wait(delay);
      await backOnline();
      if (this.isStopped) throw new UploadError(result.error);
    }
  }
}
