import type { EmailLocale } from '@repo/backend/email';
import type { InvitableRole } from '../academies/constants/academies.constants';

export const CLIENT_FRONTEND_URL = process.env.CLIENT_FRONTEND_URL;
export const ADMIN_FRONTEND_URL = process.env.ADMIN_FRONTEND_URL;

export const INVITED_ROLE_NAMES: Record<
  EmailLocale,
  Record<InvitableRole, string>
> = {
  en: { academy_moderator: 'moderator', teacher: 'teacher' },
  ar: { academy_moderator: 'مشرف', teacher: 'معلّم' },
};
