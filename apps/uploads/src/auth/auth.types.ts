import type { Request } from 'express';

export type AuthOptions =
  | { caller: 'anyone' }
  /** The API, with an app token. */
  | { caller: 'api' }
  | {
      caller: 'user';
      role?: 'super_admin';
      /** Roles let in before their email is confirmed. */
      unconfirmed?: readonly string[];
    };

/** What `@CurrentUser()` returns. */
export type RequestUser = { id: string; role: string };

export type AuthorizedRequest = Request & { user?: RequestUser };
