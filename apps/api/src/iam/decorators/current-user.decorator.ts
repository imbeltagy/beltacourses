import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthorizedRequest, RequestUser } from '../types/auth.types';

/** `null` on a `@Auth({ public: true })` route. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): RequestUser | null => {
    const request = ctx.switchToHttp().getRequest<AuthorizedRequest>();
    return request.user;
  },
);
