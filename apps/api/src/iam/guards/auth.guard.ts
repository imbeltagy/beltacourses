import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { Role } from '@repo/db';
import type { Request } from 'express';
import { AUTH_OPTIONS_KEY, isModerator } from '../constants/auth.constants';
import { TokensUtil } from '../utils/tokens.util';
import { SessionService } from '../modules/auth/session.service';
import { ResourceAccessService } from '../access/resource-access.service';
import type { AccessOptions } from '../access/access.types';
import {
  isPermission,
  type Permission,
  type RoutePermission,
} from '../constants/permissions.constants';
import type {
  AuthOptions,
  AuthorizedRequest,
  RequestUser,
} from '../types/auth.types';
import type { AccessClaims } from '../types/token.types';
import { hasAllPermissions, resourceOf } from '../utils/permissions.util';

function toArray<T>(value: T | readonly T[] | undefined): readonly T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? (value as readonly T[]) : [value as T];
}

function allowsUnconfirmed(options: AuthOptions, role: Role): boolean {
  const ignored = options.ignore_email_confirmation;
  return ignored === true || (ignored?.includes(role) ?? false);
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokensUtil: TokensUtil,
    private readonly sessionService: SessionService,
    private readonly resourceAccess: ResourceAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<AuthOptions | undefined>(
      AUTH_OPTIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!options) {
      // A wiring bug, not a client error: the AppExceptionFilter maps this to a generic 500.
      throw new Error(
        `Missing @Auth() on ${context.getClass().name}.${context.getHandler().name}`,
      );
    }

    const access: AccessOptions = options.access ?? {};
    const required = toArray(options.permissions);
    const globalPermissions = this.globalPermissions(required, access);

    const request = context.switchToHttp().getRequest<AuthorizedRequest>();

    if (options.public && options.access) {
      const granted = await this.resourceAccess.authorizeGuest(
        options.access.courses,
        required,
        request.params,
      );
      if (granted) {
        request.access = granted;
        request.user = null;
        return true;
      }
    }
    // What a guest may not have needs the same as on a private route.
    const isOpen = options.public === true && !options.access;

    const token = this.extractToken(request);
    if (!token) {
      if (!isOpen) throw new AppException(ErrorCode.UNAUTHORIZED);

      request.user = null;
      return true;
    }

    let claims: AccessClaims;
    try {
      claims = this.tokensUtil.verifyAccess(token);
    } catch (err) {
      if (!isOpen) throw err;

      request.user = null;
      return true;
    }

    // If roles are specified. Then it's not public and token is required.
    const roles = toArray(options.roles);
    if (roles.length > 0 && !roles.includes(claims.role)) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }

    // Refuse Clients if routes requires global permissions
    if (globalPermissions.length > 0 && !isModerator(claims.role))
      throw new AppException(ErrorCode.FORBIDDEN);

    // Only valid session pass
    const session = await this.sessionService.get(claims.sid);
    if (!session || session.userId !== claims.sub) {
      throw new AppException(ErrorCode.SESSION_EXPIRED);
    }

    const groupId = session.groupId;
    const permissions = session.permissions;

    // Super admin pass anyway.
    // Clients don't reach her if permissions are required.
    if (
      claims.role === Role.admin &&
      !hasAllPermissions(permissions, globalPermissions)
    ) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }

    const emailConfirmed = claims.email_confirmed === true;
    if (
      !isOpen &&
      !emailConfirmed &&
      !allowsUnconfirmed(options, claims.role)
    ) {
      throw new AppException(ErrorCode.EMAIL_NOT_CONFIRMED);
    }

    const user: RequestUser = {
      id: claims.sub,
      email: claims.email,
      emailConfirmed,
      name: claims.name,
      role: claims.role,
      sid: claims.sid,
      groupId,
      permissions,
    };
    request.access = await this.resourceAccess.authorize({
      access,
      required,
      params: request.params,
      body: request.body as unknown,
      user,
    });
    request.user = user;
    return true;
  }

  /** Permissions checked on no resource. One outside the catalog is a wiring bug. */
  private globalPermissions(
    required: readonly RoutePermission[],
    access: AccessOptions,
  ): Permission[] {
    return required
      .filter((permission) => !(resourceOf(permission) in access))
      .map((permission) => {
        if (isPermission(permission)) return permission;
        throw new Error(`"${permission}" needs \`access\` in @Auth()`);
      });
  }

  private extractToken(request: Request): string | undefined {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) return undefined;
    return header.slice('Bearer '.length).trim() || undefined;
  }
}
