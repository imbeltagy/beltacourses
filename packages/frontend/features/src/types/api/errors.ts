import { ClientErrorCode } from "@repo/frontend/utils/api-client";

/**
 * Mirrors `ErrorCode` in `packages/backend/src/errors/error-code.ts` — the
 * `error` field of every non-2xx API response. Each value has a translation
 * under `errors.api` in the message files; `localizeError` is type-checked
 * against them, so adding a code here without a message fails to compile.
 *
 * A code the API adds before this list catches up is not a bug: it renders the
 * per-request fallback instead.
 */
export const API_ERROR_CODES = [
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
  "BAD_REQUEST",
  "VALIDATION_FAILED",
  "ROUTE_NOT_FOUND",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "TOO_MANY_REQUESTS",
  "PAYLOAD_TOO_LARGE",
  "INVALID_CREDENTIALS",
  "MISSING_ACCESS_TOKEN",
  "INVALID_ACCESS_TOKEN",
  "INVALID_REFRESH_TOKEN",
  "SESSION_EXPIRED",
  "INVALID_RESET_TOKEN",
  "INCORRECT_PASSWORD",
  "PASSWORD_UNCHANGED",
  "EMAIL_NOT_CONFIRMED",
  "INVALID_CONFIRMATION_TOKEN",
  "EMAIL_ALREADY_SENT",
  "EMAIL_ALREADY_EXISTS",
  "USER_NOT_FOUND",
  "ONLY_ADMIN_CAN_HAVE_GROUP",
  "ROLE_CANNOT_BE_CHANGED",
  "USER_OWNS_ACADEMY",
  "GROUP_NAME_ALREADY_EXISTS",
  "GROUP_NOT_FOUND",
  "ACADEMY_NOT_FOUND",
  "ACADEMY_MEMBER_NOT_FOUND",
  "ACADEMY_OWNER_CANNOT_LEAVE",
  "INVALID_INVITATION_TOKEN",
  "INVITATION_FOR_ANOTHER_ACCOUNT",
  "INVITATION_NOT_FOUND",
  "INVITATION_ALREADY_PENDING",
  "ALREADY_ACADEMY_MEMBER",
  "STAFF_CANNOT_JOIN_ACADEMY",
  "COURSE_NOT_FOUND",
  "COURSE_MODULE_NOT_FOUND",
  "LECTURE_NOT_FOUND",
  "VIDEO_NOT_FOUND",
  "COURSE_OUTLINE_CHANGED",
  "INVALID_CONTENT_IMAGE",
  "COURSE_NOT_PUBLISHABLE",
  "COURSE_STATUS_CONFLICT",
  "PUBLISHED_COURSE_INCOMPLETE",
  "COURSE_HAS_PURCHASES",
  "COURSE_NOT_FOR_SALE",
  "COURSE_ALREADY_OWNED",
  "PURCHASE_NOT_FOUND",
  "PURCHASE_STATUS_CONFLICT",
  "REFUND_NOT_ALLOWED",
  "REFUND_ALREADY_REQUESTED",
  "REFUND_REQUEST_NOT_FOUND",
  "REFUND_ALREADY_DECIDED",
  "FILE_NOT_FOUND",
  "UNSUPPORTED_FILE_TYPE",
  "FILE_ALREADY_USED",
  "UPLOAD_SERVICE_UNAVAILABLE",
  "UPLOAD_NOT_FOUND",
  "UPLOAD_INCOMPLETE",
  "UPLOAD_SIZE_MISMATCH",
  "UPLOAD_LIMIT_REACHED",
  "LEDGER_UNAVAILABLE",
  "LEDGER_INSUFFICIENT_FUNDS",
  "LEDGER_REFERENCE_CONFLICT",
  "LEDGER_ALREADY_REVERTED",
  "LEDGER_TRANSACTION_NOT_FOUND",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Codes the frontend produces itself; translated under `errors.client`. */
export const CLIENT_ERROR_CODES = [
  ...Object.values(ClientErrorCode),
  /** Registration succeeded but the automatic sign-in after it did not. */
  "ACCOUNT_CREATED_LOGIN_FAILED",
] as const;

export type ClientErrorCodeValue = (typeof CLIENT_ERROR_CODES)[number];
