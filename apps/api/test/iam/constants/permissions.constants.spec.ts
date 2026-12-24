import {
  ALL_PERMISSIONS,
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
  ])('%s depends on %j', (permission, expected) => {
    expect(dependenciesOf(permission)).toEqual(expected);
  });

  it('does not let a group grant leaving an academy', () => {
    expect(ALL_PERMISSIONS).not.toContain('academies:leave');
  });
});
