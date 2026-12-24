import {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
} from '../../constants/permissions.constants';

/**
 * Documents the shape of `PERMISSION_GROUPS` — a nested object of
 * resource -> action -> entry. This is the hardcoded catalog of
 * every assignable permission; a UI renders one section per resource.
 *
 * A decorator cannot be attached to a TS index signature, so this stays a
 * plain type and the controller documents it with an inline
 * `@ApiOkResponse({ schema })` instead of `type: PermissionCatalogResponse`.
 */
export type PermissionCatalogResponse = typeof PERMISSION_GROUPS;

export const PERMISSION_CATALOG_SCHEMA = {
  type: 'object' as const,
  additionalProperties: {
    type: 'object' as const,
    additionalProperties: {
      type: 'object' as const,
      required: ['permission', 'depends_on'],
      properties: {
        permission: { type: 'string' as const, enum: [...ALL_PERMISSIONS] },
        depends_on: {
          type: 'array' as const,
          items: { type: 'string' as const, enum: [...ALL_PERMISSIONS] },
        },
      },
    },
  },
  example: PERMISSION_GROUPS,
  description:
    'The hardcoded catalog of every assignable permission. `depends_on` lists the permissions a group form should select with it; the API does not enforce it.',
};
