import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AppTokens } from "@repo/backend/app-token";
import {
  AccessTokenVerifier,
  assertSessionOf,
  bearerToken,
  SessionReader,
} from "@repo/backend/auth";
import { AppException, ErrorCode } from "@repo/backend/errors";
import { AUTH_OPTIONS_KEY } from "./auth.decorator";
import type { AuthOptions, AuthorizedRequest, RequestUser } from "./auth.types";

type UserOptions = Extract<AuthOptions, { caller: "user" }>;

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: AccessTokenVerifier,
    private readonly sessions: SessionReader,
    private readonly appTokens: AppTokens,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<AuthOptions | undefined>(
      AUTH_OPTIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!options) {
      // A wiring bug: the AppExceptionFilter maps this to a generic 500.
      throw new Error(
        `Missing @Auth() on ${context.getClass().name}.${context.getHandler().name}`,
      );
    }
    if (options.caller === "anyone") return true;

    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    const header = request.headers.authorization;
    if (options.caller === "api") {
      this.appTokens.assertFrom("api", header);
      return true;
    }
    request.user = await this.authorizeUser(options, header);
    return true;
  }

  private async authorizeUser(
    { role, unconfirmed }: UserOptions,
    header: string | undefined,
  ): Promise<RequestUser> {
    const token = bearerToken(header);
    if (!token) throw new AppException(ErrorCode.UNAUTHORIZED);
    const claims = this.tokens.verify(token);
    if (role && claims.role !== role) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }

    assertSessionOf(await this.sessions.get(claims.sid), claims);

    if (
      claims.email_confirmed !== true &&
      !unconfirmed?.includes(claims.role)
    ) {
      throw new AppException(ErrorCode.EMAIL_NOT_CONFIRMED);
    }
    return { id: claims.sub, role: claims.role };
  }
}
