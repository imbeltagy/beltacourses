export const PERMISSIONS = {
  USERS_FULL_ACCESS: 'users:*',
  USERS_READ: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',

  GROUPS_FULL_ACCESS: 'groups:*',
  GROUPS_READ: 'groups:read',
  GROUPS_CREATE: 'groups:create',
  GROUPS_UPDATE: 'groups:update',
  GROUPS_DELETE: 'groups:delete',

  ACADEMIES_FULL_ACCESS: 'academies:*',
  ACADEMIES_READ: 'academies:read',
  ACADEMIES_UPDATE: 'academies:update',
  ACADEMIES_READ_MEMBERS: 'academies:read_members',
  ACADEMIES_REMOVE_MEMBER: 'academies:remove_member',
  ACADEMIES_READ_INVITATIONS: 'academies:read_invitations',
  ACADEMIES_SEND_INVITATION: 'academies:send_invitation',
  ACADEMIES_CANCEL_INVITATION: 'academies:cancel_invitation',
  ACADEMIES_SET_PROFIT_SHARE: 'academies:set_profit_share',

  COURSES_FULL_ACCESS: 'courses:*',
  COURSES_READ: 'courses:read',
  COURSES_READ_CONTENT: 'courses:read_content',
  COURSES_UPDATE: 'courses:update',
  COURSES_SET_PRICE: 'courses:set_price',
  COURSES_PUBLISH: 'courses:publish',
  COURSES_CLOSE: 'courses:close',
  COURSES_DELETE: 'courses:delete',

  FEES_FULL_ACCESS: 'fees:*',
  FEES_UPDATE: 'fees:update',

  PURCHASES_FULL_ACCESS: 'purchases:*',
  PURCHASES_READ: 'purchases:read',

  REFUNDS_FULL_ACCESS: 'refunds:*',
  REFUNDS_READ: 'refunds:read',
  REFUNDS_DECIDE: 'refunds:decide',

  LEDGER_FULL_ACCESS: 'ledger:*',
  LEDGER_READ: 'ledger:read',
  LEDGER_CREATE_TRANSACTION: 'ledger:create_transaction',
  LEDGER_REVERT_TRANSACTION: 'ledger:revert_transaction',
  LEDGER_UPDATE_METADATA: 'ledger:update_metadata',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Granted only by a resource's policy, never by an admin group. */
export const MEMBER_PERMISSIONS = {
  ACADEMIES_LEAVE: 'academies:leave',
  ACADEMIES_CREATE_COURSE: 'academies:create_course',
  ACADEMIES_READ_COURSES: 'academies:read_courses',
} as const;

/** What `@Auth()` can require. */
export type RoutePermission =
  | Permission
  | (typeof MEMBER_PERMISSIONS)[keyof typeof MEMBER_PERMISSIONS];

export type CatalogEntry = {
  permission: Permission;
  /** For the group form only: the API does not enforce it. */
  depends_on: readonly Permission[];
};

/** The shape `GET /groups/permissions` returns */
export const PERMISSION_GROUPS = {
  USERS: {
    FULL_ACCESS: { permission: PERMISSIONS.USERS_FULL_ACCESS, depends_on: [] },
    READ: { permission: PERMISSIONS.USERS_READ, depends_on: [] },
    CREATE: {
      permission: PERMISSIONS.USERS_CREATE,
      depends_on: [PERMISSIONS.USERS_READ],
    },
    UPDATE: {
      permission: PERMISSIONS.USERS_UPDATE,
      depends_on: [PERMISSIONS.USERS_READ],
    },
    DELETE: {
      permission: PERMISSIONS.USERS_DELETE,
      depends_on: [PERMISSIONS.USERS_READ],
    },
  },
  GROUPS: {
    FULL_ACCESS: { permission: PERMISSIONS.GROUPS_FULL_ACCESS, depends_on: [] },
    READ: { permission: PERMISSIONS.GROUPS_READ, depends_on: [] },
    CREATE: {
      permission: PERMISSIONS.GROUPS_CREATE,
      depends_on: [PERMISSIONS.GROUPS_READ],
    },
    UPDATE: {
      permission: PERMISSIONS.GROUPS_UPDATE,
      depends_on: [PERMISSIONS.GROUPS_READ],
    },
    DELETE: {
      permission: PERMISSIONS.GROUPS_DELETE,
      depends_on: [PERMISSIONS.GROUPS_READ],
    },
  },
  ACADEMIES: {
    FULL_ACCESS: {
      permission: PERMISSIONS.ACADEMIES_FULL_ACCESS,
      depends_on: [],
    },
    READ: { permission: PERMISSIONS.ACADEMIES_READ, depends_on: [] },
    UPDATE: {
      permission: PERMISSIONS.ACADEMIES_UPDATE,
      depends_on: [PERMISSIONS.ACADEMIES_READ],
    },
    READ_MEMBERS: {
      permission: PERMISSIONS.ACADEMIES_READ_MEMBERS,
      depends_on: [PERMISSIONS.ACADEMIES_READ],
    },
    REMOVE_MEMBER: {
      permission: PERMISSIONS.ACADEMIES_REMOVE_MEMBER,
      depends_on: [PERMISSIONS.ACADEMIES_READ_MEMBERS],
    },
    READ_INVITATIONS: {
      permission: PERMISSIONS.ACADEMIES_READ_INVITATIONS,
      depends_on: [PERMISSIONS.ACADEMIES_READ],
    },
    SEND_INVITATION: {
      permission: PERMISSIONS.ACADEMIES_SEND_INVITATION,
      depends_on: [PERMISSIONS.ACADEMIES_READ_INVITATIONS],
    },
    CANCEL_INVITATION: {
      permission: PERMISSIONS.ACADEMIES_CANCEL_INVITATION,
      depends_on: [PERMISSIONS.ACADEMIES_READ_INVITATIONS],
    },
    SET_PROFIT_SHARE: {
      permission: PERMISSIONS.ACADEMIES_SET_PROFIT_SHARE,
      depends_on: [PERMISSIONS.ACADEMIES_READ_MEMBERS],
    },
  },
  COURSES: {
    FULL_ACCESS: {
      permission: PERMISSIONS.COURSES_FULL_ACCESS,
      depends_on: [],
    },
    READ: { permission: PERMISSIONS.COURSES_READ, depends_on: [] },
    READ_CONTENT: {
      permission: PERMISSIONS.COURSES_READ_CONTENT,
      depends_on: [PERMISSIONS.COURSES_READ],
    },
    UPDATE: {
      permission: PERMISSIONS.COURSES_UPDATE,
      depends_on: [PERMISSIONS.COURSES_READ_CONTENT],
    },
    SET_PRICE: {
      permission: PERMISSIONS.COURSES_SET_PRICE,
      depends_on: [PERMISSIONS.COURSES_READ],
    },
    PUBLISH: {
      permission: PERMISSIONS.COURSES_PUBLISH,
      depends_on: [PERMISSIONS.COURSES_READ],
    },
    CLOSE: {
      permission: PERMISSIONS.COURSES_CLOSE,
      depends_on: [PERMISSIONS.COURSES_READ],
    },
    DELETE: {
      permission: PERMISSIONS.COURSES_DELETE,
      depends_on: [PERMISSIONS.COURSES_READ],
    },
  },
  FEES: {
    FULL_ACCESS: { permission: PERMISSIONS.FEES_FULL_ACCESS, depends_on: [] },
    UPDATE: {
      permission: PERMISSIONS.FEES_UPDATE,
      depends_on: [],
    },
  },
  PURCHASES: {
    FULL_ACCESS: {
      permission: PERMISSIONS.PURCHASES_FULL_ACCESS,
      depends_on: [],
    },
    READ: { permission: PERMISSIONS.PURCHASES_READ, depends_on: [] },
  },
  REFUNDS: {
    FULL_ACCESS: {
      permission: PERMISSIONS.REFUNDS_FULL_ACCESS,
      depends_on: [],
    },
    READ: { permission: PERMISSIONS.REFUNDS_READ, depends_on: [] },
    DECIDE: {
      permission: PERMISSIONS.REFUNDS_DECIDE,
      depends_on: [PERMISSIONS.REFUNDS_READ],
    },
  },
  LEDGER: {
    FULL_ACCESS: { permission: PERMISSIONS.LEDGER_FULL_ACCESS, depends_on: [] },
    READ: { permission: PERMISSIONS.LEDGER_READ, depends_on: [] },
    CREATE_TRANSACTION: {
      permission: PERMISSIONS.LEDGER_CREATE_TRANSACTION,
      depends_on: [PERMISSIONS.LEDGER_READ],
    },
    REVERT_TRANSACTION: {
      permission: PERMISSIONS.LEDGER_REVERT_TRANSACTION,
      depends_on: [PERMISSIONS.LEDGER_READ],
    },
    UPDATE_METADATA: {
      permission: PERMISSIONS.LEDGER_UPDATE_METADATA,
      depends_on: [PERMISSIONS.LEDGER_READ],
    },
  },
} as const satisfies Record<string, Record<string, CatalogEntry>>;

/** Flat allow-list. `POST/PATCH /groups` validates every incoming string against this. */
export const ALL_PERMISSIONS: readonly Permission[] = Object.values(
  PERMISSIONS,
) as Permission[];

export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as readonly string[]).includes(value);
}
