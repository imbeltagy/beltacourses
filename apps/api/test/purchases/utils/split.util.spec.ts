import { splitPrice } from '../../../src/purchases/utils/split.util';

describe('splitPrice', () => {
  it.each([
    ['own course', 1999, 20, null, false, [400, 1599, 0]],
    ['academy course', 1999, 20, 60, true, [400, 959, 640]],
    ['academy staff course', 1000, 20, null, true, [200, 0, 800]],
    ['free course', 0, 20, 60, true, [0, 0, 0]],
    ['whole fee', 999, 100, null, false, [999, 0, 0]],
    ['halves', 101, 50, 50, true, [51, 25, 25]],
  ])(
    'splits an %s',
    (_, price_cents, platform_fee_percent, share, is_academy, parts) => {
      const split = splitPrice({
        price_cents,
        platform_fee_percent,
        teacher_share_percent: share,
        is_academy,
      });

      expect([
        split.platform_cents,
        split.teacher_cents,
        split.academy_cents,
      ]).toEqual(parts);
    },
  );
});
