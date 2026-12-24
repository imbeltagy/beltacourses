import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { isUUID } from 'class-validator';
import {
  isPermission,
  type RoutePermission,
} from '../constants/permissions.constants';
import type { RequestUser } from '../types/auth.types';
import { hasGlobalPermission, resourceOf } from '../utils/permissions.util';
import { AcademyAccessResolver } from './academy-access.resolver';
import { academyPolicy } from './academy.policy';
import type {
  AccessOptions,
  AccessResources,
  ResourceName,
} from './access.types';

type ResourceDefinition<T> = {
  resolve: (id: string, userId: string) => Promise<T | null>;
  policy: (resource: T) => readonly RoutePermission[];
  notFound: ErrorCode;
};

type AccessRequest = {
  access: AccessOptions;
  required: readonly RoutePermission[];
  params: Record<string, unknown>;
  user: RequestUser;
};

@Injectable()
export class ResourceAccessService {
  private readonly definitions: {
    [R in ResourceName]: ResourceDefinition<AccessResources[R]>;
  };

  constructor(academies: AcademyAccessResolver) {
    this.definitions = {
      academies: {
        resolve: (id, userId) => academies.resolve(id, userId),
        policy: academyPolicy,
        notFound: ErrorCode.ACADEMY_NOT_FOUND,
      },
    };
  }

  /** Loads every resource in `access`, or throws when one is missing or refused. */
  async authorize({
    access,
    required,
    params,
    user,
  }: AccessRequest): Promise<Partial<AccessResources>> {
    const resources: Partial<AccessResources> = {};

    for (const name of Object.keys(access) as ResourceName[]) {
      const id = this.readId(params, access[name]?.param);
      const permissions = required.filter((p) => resourceOf(p) === name);
      if (permissions.length === 0) {
        throw new Error(`\`access.${name}\` has no permission to check`);
      }
      resources[name] = await this.authorizeOne(name, id, permissions, user);
    }

    return resources;
  }

  private async authorizeOne<R extends ResourceName>(
    name: R,
    id: string,
    required: readonly RoutePermission[],
    user: RequestUser,
  ): Promise<AccessResources[R]> {
    const { resolve, policy, notFound } = this.definitions[name];

    const resource = isUUID(id) ? await resolve(id, user.id) : null;
    if (!resource) throw new AppException(notFound);

    const granted = policy(resource);
    const allowed = required.every(
      (permission) =>
        granted.includes(permission) ||
        (isPermission(permission) && hasGlobalPermission(user, permission)),
    );
    if (!allowed) throw new AppException(ErrorCode.FORBIDDEN);

    return resource;
  }

  private readId(
    params: Record<string, unknown>,
    param: string | undefined,
  ): string {
    const id = param === undefined ? undefined : params[param];
    if (typeof id !== 'string') {
      throw new Error(`The route has no "${param}" path param`);
    }
    return id;
  }
}
