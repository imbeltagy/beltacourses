export type RegisterableRole = "student" | "teacher";

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  /** 8–72 characters, enforced by the API. */
  password: string;
  /** 2–100 characters, enforced by the API. */
  name: string;
  role: RegisterableRole;
};

export type ForgotPasswordRequest = {
  email: string;
};

export type ResetPasswordRequest = {
  token: string;
  new_password: string;
  logout_other_sessions: boolean;
};

export type ChangePasswordRequest = {
  old_password: string;
  new_password: string;
  logout_other_sessions: boolean;
};

export type ConfirmEmailRequest = {
  token: string;
};

export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  /** Access token lifetime in seconds. */
  expires_in: number;
  /** Refresh token lifetime in seconds. */
  refresh_expires_in: number;
};

export type RefreshResponse = LoginResponse;

/**
 * What the app's own `auth` route handlers return to the browser.
 * The refresh token never leaves the httpOnly cookie.
 */
export type SessionResponse = {
  access_token: string;
};
