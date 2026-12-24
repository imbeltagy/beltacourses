import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { ResourceName } from '../access/access.types';
import type { AuthorizedRequest } from '../types/auth.types';

/** The resource `AuthGuard` loaded for `access` in `@Auth()`. */
export const AccessResource = createParamDecorator(
  (name: ResourceName, ctx: ExecutionContext) => {
    const { access } = ctx.switchToHttp().getRequest<AuthorizedRequest>();
    const resource = access?.[name];
    if (!resource) throw new Error(`Missing \`access.${name}\` in @Auth()`);
    return resource;
  },
);
