import type { ApiErrorCode } from "../../types/api/errors";

export const INVALID_TOKEN_ERRORS: string[] = [
  "INVALID_INVITATION_TOKEN",
  "VALIDATION_FAILED",
] satisfies ApiErrorCode[];
