import { isPriceCents } from '../../../src/courses/utils/price.util';

describe('isPriceCents', () => {
  it.each([0, 100, 1999, 1_000_000])('accepts %p', (value) => {
    expect(isPriceCents(value)).toBe(true);
  });

  it.each([-1, 1, 99, 100.5, 1_000_001, NaN, '100', null, undefined, true])(
    'refuses %p',
    (value) => {
      expect(isPriceCents(value)).toBe(false);
    },
  );
});
