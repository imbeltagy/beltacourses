import { toPurchaseNumber } from '../../../src/purchases/utils/purchase-number.util';

describe('toPurchaseNumber', () => {
  it.each(['10495', 'BC-10495', 'bc10495'])('reads %s', (text) => {
    expect(toPurchaseNumber(text)).toBe(10495);
  });

  it.each(['Algebra 2', 'BC-', '-5', '1.5', '99999999999'])(
    'finds no number in %s',
    (text) => expect(toPurchaseNumber(text)).toBeUndefined(),
  );
});
