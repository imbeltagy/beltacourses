import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthorizedRequest, RequestUser } from "./auth.types";

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): RequestUser | undefined =>
    ctx.switchToHttp().getRequest<AuthorizedRequest>().user,
);
