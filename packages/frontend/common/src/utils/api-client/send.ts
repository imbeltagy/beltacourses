import type { RequestOptions } from "./types";

/** `fetch`, or `XMLHttpRequest` when the caller follows the upload. Rejects when no response arrives. */
export function send(
  url: string,
  init: RequestInit,
  onUploadProgress: RequestOptions["onUploadProgress"],
): Promise<Response> {
  if (!onUploadProgress) return fetch(url, init);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const { signal } = init;
    const abort = () => xhr.abort();

    xhr.open(init.method ?? "GET", url);
    new Headers(init.headers).forEach((value, key) =>
      xhr.setRequestHeader(key, value),
    );
    xhr.upload.onprogress = ({ loaded, total }) =>
      onUploadProgress(loaded, total);
    xhr.onload = () =>
      resolve(
        new Response(xhr.responseText || null, {
          status: xhr.status,
          headers: {
            "content-type": xhr.getResponseHeader("content-type") ?? "",
          },
        }),
      );
    xhr.onerror = () => reject(new TypeError("Network request failed"));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.onloadend = () => signal?.removeEventListener("abort", abort);

    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    signal?.addEventListener("abort", abort);
    xhr.send(init.body as XMLHttpRequestBodyInit);
  });
}
