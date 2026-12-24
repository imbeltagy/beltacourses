/** Stored in Redis under `email-confirmation:{hash}`. */
export type EmailConfirmation = {
  userId: string;
  /** The address the link was sent to. */
  email: string;
};
