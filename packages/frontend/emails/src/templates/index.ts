import type { ComponentType } from "react";
import type { EmailProps } from "../i18n.ts";
import AcademyInvitation from "./academy-invitation.tsx";
import AcademyMemberLeft from "./academy-member-left.tsx";
import AcademyMemberRemoved from "./academy-member-removed.tsx";
import AccountCreated from "./account-created.tsx";
import LoginNotification from "./login-notification.tsx";
import ProfitShare from "./profit-share.tsx";
import RefundRejected from "./refund-rejected.tsx";
import ResetPassword from "./reset-password.tsx";
import VerifyEmail from "./verify-email.tsx";

/** The key is the file name under `dist/<locale>/` and the section in each locale file. */
export const templates = {
  "account-created": AccountCreated,
  "verify-email": VerifyEmail,
  "reset-password": ResetPassword,
  "academy-invitation": AcademyInvitation,
  "academy-member-removed": AcademyMemberRemoved,
  "academy-member-left": AcademyMemberLeft,
  "profit-share": ProfitShare,
  "refund-rejected": RefundRejected,
  "login-notification": LoginNotification,
} satisfies Record<string, ComponentType<EmailProps & { logoUrl: string }>>;

export type TemplateName = keyof typeof templates;
