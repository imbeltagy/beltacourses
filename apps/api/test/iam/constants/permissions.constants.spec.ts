import {
  ALL_PERMISSIONS,
  MEMBER_PERMISSIONS,
  PERMISSION_GROUPS,
  type CatalogEntry,
} from '../../../src/iam/constants/permissions.constants';

const entries: CatalogEntry[] = Object.values(PERMISSION_GROUPS).flatMap(
  (resource) => Object.values(resource) as CatalogEntry[],
);

const dependenciesOf = (permission: string) =>
  entries.find((entry) => entry.permission === permission)?.depends_on;

describe('PERMISSION_GROUPS', () => {
  it('lists every permission exactly once', () => {
    expect(entries.map((entry) => entry.permission).sort()).toEqual(
      [...ALL_PERMISSIONS].sort(),
    );
  });

  it.each([
    ['users:*', []],
    ['users:read', []],
    ['users:create', ['users:read']],
    ['users:update', ['users:read']],
    ['users:delete', ['users:read']],
    ['groups:read', []],
    ['groups:create', ['groups:read']],
    ['groups:update', ['groups:read']],
    ['groups:delete', ['groups:read']],
    ['academies:*', []],
    ['academies:read', []],
    ['academies:update', ['academies:read']],
    ['academies:read_members', ['academies:read']],
    ['academies:remove_member', ['academies:read_members']],
    ['academies:read_invitations', ['academies:read']],
    ['academies:send_invitation', ['academies:read_invitations']],
    ['academies:cancel_invitation', ['academies:read_invitations']],
    ['courses:*', []],
    ['courses:read', []],
    ['courses:read_content', ['courses:read']],
    ['courses:update', ['courses:read_content']],
    ['courses:set_price', ['courses:read']],
    ['courses:publish', ['courses:read']],
    ['courses:close', ['courses:read']],
    ['courses:delete', ['courses:read']],
  ])('%s depends on %j', (permission, expected) => {
    expect(dependenciesOf(permission)).toEqual(expected);
  });

  it.each(Object.values(MEMBER_PERMISSIONS))(
    'does not let a group grant %s',
    (permission) => {
      expect(ALL_PERMISSIONS).not.toContain(permission);
    },
  );
});
