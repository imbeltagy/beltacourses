export const SIGN_UP_ROLES = ["student", "teacher", "academy"] as const;

export type SignUpRole = (typeof SIGN_UP_ROLES)[number];

export const isSignUpRole = (value: unknown): value is SignUpRole =>
  (SIGN_UP_ROLES as readonly unknown[]).includes(value);
