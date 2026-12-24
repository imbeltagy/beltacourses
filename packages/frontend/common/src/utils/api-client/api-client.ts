// `RequestOptions.next` is Next's augmentation of `RequestInit`
/// <reference types="next/types/global" />

import { buildUrl, parseErrorBody } from "./helpers";
import { send } from "./send";
import {
  APIMethod,
  ApiClientErrorResponse,
  ApiClientResponse,
  ClientErrorCode,
  RequestOptions,
} from "./types";
import { ErrorNotifier } from "../error-notifier";
import { useAuthStore } from "../auth-store";

type RefreshResult = { success: true } | ApiClientErrorResponse;

type RefreshResponsePayload = {
  access_token: string;
};

/** An error response the client produced itself, with no API body behind it. */
function failure(
  status: number,
  error: string,
  message?: string,
): ApiClientErrorResponse {
  return {
    success: false,
    data: null,
    status,
    code: status,
    error,
    ...(message ? { message } : {}),
  };
}

/**
 * Browser-only: the access token is kept in `useAuthStore`, and the httpOnly
 * cookies are owned by the same-origin route handlers it calls to refresh or
 * end the session
 */
export class ApiClient {
  // Set once by `configure`. This package cannot import the endpoint map from
  // `@repo/frontend-features` (that would invert the dependency), so the URLs
  // it needs to call itself are injected instead of read from the env.
  private static refreshUrl: string | undefined;
  private static logoutUrl: string | undefined;

  // Concurrent 401/403s all await this same in-flight refresh instead of each
  // firing their own request against the refresh endpoint.
  private static refreshPromise: Promise<RefreshResult> | null = null;

  private constructor() {}

  static configure({
    refreshUrl,
    logoutUrl,
  }: {
    refreshUrl: string;
    logoutUrl: string;
  }) {
    ApiClient.refreshUrl = refreshUrl;
    ApiClient.logoutUrl = logoutUrl;
  }

  private static async performRefresh(): Promise<RefreshResult> {
    if (!ApiClient.refreshUrl) {
      throw new Error(
        "ApiClient.configure({ refreshUrl, logoutUrl }) must be called before an authenticated request can refresh its token.",
      );
    }

    // On a 401 the route handler has already cleared the cookies.
    const res = await fetch(ApiClient.refreshUrl, { method: "POST" });

    const isJson = res.headers
      .get("content-type")
      ?.includes("application/json");
    let payload: unknown;
    try {
      payload = isJson ? await res.json() : await res.text();
    } catch {
      payload = undefined;
    }

    if (!res.ok) {
      // Reloading on any other status would loop: the cookies are still there.
      if (res.status === 401) ApiClient.reload();

      const body = parseErrorBody(payload);
      return body
        ? { success: false, data: null, status: res.status, ...body }
        : failure(
            res.status,
            ClientErrorCode.INVALID_ERROR_RESPONSE,
            undefined,
          );
    }

    const { access_token } = payload as RefreshResponsePayload;
    useAuthStore.getState().setAccessToken(access_token);

    return { success: true };
  }

  /** Replaces the tokens. A dead session is ended, and the page reloads. */
  static async refreshSession(): Promise<RefreshResult> {
    const result = await ApiClient.refreshOnce();
    if (result.success) return result;

    return ApiClient.fail(
      { method: "POST", url: ApiClient.refreshUrl ?? "" },
      result,
    );
  }

  private static refreshOnce(): Promise<RefreshResult> {
    if (!ApiClient.refreshPromise) {
      const run = () => ApiClient.performRefresh();

      // Refresh tokens are single-use, so tabs must take turns. `locks` needs HTTPS or localhost.
      const locked = async (): Promise<RefreshResult> =>
        navigator.locks
          ? await navigator.locks.request("auth-refresh", run)
          : run();

      ApiClient.refreshPromise = locked()
        .catch((): RefreshResult => failure(0, ClientErrorCode.NETWORK_ERROR))
        .finally(() => {
          ApiClient.refreshPromise = null;
        });
    }

    return ApiClient.refreshPromise;
  }

  private static reload() {
    window.location.reload();
  }

  /**
   * Ends the session: the route handler revokes it and clears the cookies, the
   * in-memory token is dropped, and the reload lets the server guards redirect.
   * Used by the logout button, and when a retried request still gets a 401.
   */
  static async logout(): Promise<void> {
    try {
      if (ApiClient.logoutUrl) {
        await fetch(ApiClient.logoutUrl, { method: "POST" });
      }
    } catch {
      // Best effort — the local session is dropped either way.
    }

    useAuthStore.getState().setAccessToken(undefined);
    ApiClient.reload();
  }

  /** Reports a failed response to the error notifier, then returns it. */
  private static fail(
    context: {
      method: APIMethod;
      url: string;
      body?: RequestOptions["body"];
      responsePayload?: unknown;
    },
    response: ApiClientErrorResponse,
  ): ApiClientErrorResponse {
    ErrorNotifier.notify({
      source: "api-client",
      method: context.method,
      url: context.url,
      status: response.status,
      error: response.error,
      message: response.message,
      requestBody: context.body,
      responsePayload: context.responsePayload,
    });

    return response;
  }

  // Never throws — every path resolves to an ApiClientResponse.
  private static async apiRequest<ResponseType = void>(
    url: string,
    method: APIMethod,
    options?: RequestOptions,
    retried = false,
  ): Promise<ApiClientResponse<ResponseType>> {
    const fullUrl = buildUrl(url, options?.params, options?.queries);

    try {
      if (!options?.guest && !useAuthStore.getState().accessToken) {
        const refreshResult = await ApiClient.refreshOnce();

        if (!refreshResult.success) {
          return ApiClient.fail(
            { method, url: fullUrl, body: options?.body },
            refreshResult,
          );
        }
      }

      const headers: Record<string, string> = {};

      if (!(options?.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
      }

      if (!options?.guest) {
        const accessToken = useAuthStore.getState().accessToken;
        if (accessToken) {
          headers["Authorization"] = `Bearer ${accessToken}`;
        }
      }

      const res = await send(
        fullUrl,
        {
          method,
          headers: { ...headers, ...(options?.headers || {}) } as HeadersInit,
          body:
            options?.body instanceof FormData
              ? options?.body
              : JSON.stringify(options?.body),
          cache: options?.cache,
          next: options?.next,
          signal: options?.signal,
        },
        options?.onUploadProgress,
      );

      const isJson = res.headers
        .get("content-type")
        ?.includes("application/json");
      let payload: unknown;
      try {
        payload = isJson ? await res.json() : (await res.text()) || undefined;
      } catch {
        payload = undefined;
      }

      const isSuccess = res.status >= 200 && res.status < 400;

      if (isSuccess) {
        return {
          success: true,
          data: payload as ResponseType,
          status: res.status,
        };
      }

      if (
        (res.status === 401 || res.status === 403) &&
        !retried &&
        !options?.guest
      ) {
        const refreshResult = await ApiClient.refreshOnce();

        if (refreshResult.success) {
          return ApiClient.apiRequest<ResponseType>(url, method, options, true);
        }

        return ApiClient.fail(
          { method, url: fullUrl, body: options?.body },
          refreshResult,
        );
      }

      if (retried && res.status === 401 && !options?.guest) {
        await ApiClient.logout();
      }

      const body = parseErrorBody(payload);

      if (!body) {
        // A non-2xx that broke the `{ code, error, message? }` contract.
        return ApiClient.fail(
          {
            method,
            url: fullUrl,
            body: options?.body,
            responsePayload: payload,
          },
          failure(res.status, ClientErrorCode.INVALID_ERROR_RESPONSE),
        );
      }

      return ApiClient.fail(
        { method, url: fullUrl, body: options?.body },
        { success: false, data: null, status: res.status, ...body },
      );
    } catch {
      // Stopped on purpose, so there is nothing to report.
      if (options?.signal?.aborted) return failure(0, ClientErrorCode.ABORTED);

      return ApiClient.fail(
        { method, url: fullUrl, body: options?.body },
        failure(0, ClientErrorCode.NETWORK_ERROR),
      );
    }
  }

  static get<ResponseType = void>(
    path: string,
    options?: Omit<RequestOptions, "body">,
  ) {
    return ApiClient.apiRequest<ResponseType>(path, "GET", options);
  }

  static post<ResponseType = void>(
    path: string,
    body: object | FormData,
    options?: Omit<RequestOptions, "body">,
  ) {
    return ApiClient.apiRequest<ResponseType>(path, "POST", {
      ...options,
      body,
    });
  }

  static put<ResponseType = void>(
    path: string,
    body: object | FormData,
    options?: Omit<RequestOptions, "body">,
  ) {
    return ApiClient.apiRequest<ResponseType>(path, "PUT", {
      ...options,
      body,
    });
  }

  static patch<ResponseType = void>(
    path: string,
    body: object | FormData,
    options?: Omit<RequestOptions, "body">,
  ) {
    return ApiClient.apiRequest<ResponseType>(path, "PATCH", {
      ...options,
      body,
    });
  }

  static delete<ResponseType = void>(
    path: string,
    options?: Omit<RequestOptions, "body">,
  ) {
    return ApiClient.apiRequest<ResponseType>(path, "DELETE", options);
  }
}
