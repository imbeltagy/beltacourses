import {
  invitationStatusOf,
  whereInvitationStatus,
} from '../../../src/academies/utils/invitation-status.util';

const NOW = new Date('2026-08-01T00:00:00.000Z');
const LATER = new Date('2026-08-01T00:00:00.001Z');

describe('invitation status', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(NOW));
  afterEach(() => jest.useRealTimers());

  it.each([
    ['pending', LATER, 'pending'],
    ['pending', NOW, 'expired'],
    ['accepted', NOW, 'accepted'],
    ['declined', NOW, 'declined'],
    ['cancelled', NOW, 'cancelled'],
  ] as const)('%s until %s is %s', (status, expires_at, expected) => {
    expect(invitationStatusOf({ status, expires_at })).toBe(expected);
  });

  it.each([
    ['pending', { status: 'pending', expires_at: { gt: NOW } }],
    ['expired', { status: 'pending', expires_at: { lte: NOW } }],
    ['accepted', { status: 'accepted' }],
    ['declined', { status: 'declined' }],
    ['cancelled', { status: 'cancelled' }],
  ] as const)('filters %s', (status, expected) => {
    expect(whereInvitationStatus(status)).toEqual(expected);
  });
});
