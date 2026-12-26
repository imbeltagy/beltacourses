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
  AccessSources,
  LoadedResources,
  ResourceName,
} from './access.types';

/** How to load a resource, and what the caller may do with it. */
export type ResourceDefinition<R extends ResourceName> = {
  resolve: (
    id: string,
    /** `null` for a guest. */
    userId: string | null,
    source: AccessSources[R],
  ) => Promise<AccessResources[R] | null>;
  policy: (resource: AccessResources[R]) => readonly RoutePermission[];
  notFound: (source: AccessSources[R]) => ErrorCode;
};

type AccessRequest = {
  access: AccessOptions;
  required: readonly RoutePermission[];
  params: Record<string, unknown>;
  body: unknown;
  user: RequestUser;
};

@Injectable()
export class ResourceAccessService {
  private readonly definitions: {
    [R in ResourceName]?: ResourceDefinition<R>;
  } = {};

  constructor(academies: AcademyAccessResolver) {
    this.register('academies', {
      // Never asked for a guest: `authorizeGuest` opens only courses.
      resolve: (id, userId) => academies.resolve(id, userId as string),
      policy: academyPolicy,
      notFound: () => ErrorCode.ACADEMY_NOT_FOUND,
    });
  }

  /** For the module that owns the resource. Call it from a constructor, before any request. */
  register<R extends ResourceName>(
    name: R,
    definition: ResourceDefinition<R>,
  ): void {
    Object.assign(this.definitions, { [name]: definition });
  }

  /** Loads every resource in `access`, or throws when one is missing or refused. */
  async authorize(request: AccessRequest): Promise<LoadedResources> {
    const resources: LoadedResources = {};
    for (const name of Object.keys(request.access) as ResourceName[]) {
      await this.authorizeOne(name, request, resources);
    }
    return resources;
  }

  /** `null` when a guest may not. Only a course has anything a guest may use. */
  async authorizeGuest(
    source: AccessSources['courses'],
    required: readonly RoutePermission[],
    params: Record<string, unknown>,
  ): Promise<LoadedResources | null> {
    const id = this.readParam(source.param, params);
    const { resolve, policy, notFound } = this.definitionOf('courses');
    const course = isUUID(id) ? await resolve(id, null, source) : null;
    if (!course) throw new AppException(notFound(source));

    const granted = policy(course);
    return required.every((permission) => granted.includes(permission))
      ? { courses: course }
      : null;
  }

  private async authorizeOne<R extends ResourceName>(
    name: R,
    request: AccessRequest,
    resources: LoadedResources,
  ): Promise<void> {
    const { required, user } = request;
    const source = request.access[name] as AccessSources[R];
    const permissions = required.filter((p) => resourceOf(p) === name);
    if (permissions.length === 0) {
      throw new Error(`\`access.${name}\` has no permission to check`);
    }

    const id = this.readId(source, request);
    if (id === null) {
      resources[name] = null;
      return;
    }

    const { resolve, policy, notFound } = this.definitionOf(name);
    const resource =
      typeof id === 'string' && isUUID(id)
        ? await resolve(id, user.id, source)
        : null;
    if (!resource) throw new AppException(notFound(source));

    const granted = policy(resource);
    const allowed = permissions.every(
      (permission) =>
        granted.includes(permission) ||
        (isPermission(permission) && hasGlobalPermission(user, permission)),
    );
    if (!allowed) throw new AppException(ErrorCode.FORBIDDEN);

    resources[name] = resource;
  }

  private definitionOf<R extends ResourceName>(name: R): ResourceDefinition<R> {
    const definition = this.definitions[name];
    if (!definition) throw new Error(`Nothing registered \`${name}\``);
    return definition;
  }

  /** Not validated yet. `null` when an optional id was not sent and is not needed. */
  private readId(
    source: AccessSources[ResourceName],
    { params, body, user }: AccessRequest,
  ): unknown {
    if ('param' in source) return this.readParam(source.param, params);

    const id = (body as Record<string, unknown> | undefined)?.[source.body];
    if (id !== undefined && id !== null) return id;
    if (user.role !== source.otherwise) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }
    return null;
  }

  private readParam(name: string, params: Record<string, unknown>): string {
    const id = params[name];
    if (typeof id !== 'string') {
      throw new Error(`The route has no "${name}" path param`);
    }
    return id;
  }
}
