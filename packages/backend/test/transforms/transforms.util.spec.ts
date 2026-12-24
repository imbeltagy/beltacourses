import type { TransformFnParams } from 'class-transformer';
import { toCleanText, trim } from '../../src/transforms';

const params = (value: unknown) => ({ value }) as TransformFnParams;

describe('toCleanText', () => {
  it('uses Unix line breaks and drops NUL characters', () => {
    expect(toCleanText(params('a\r\nb\0c'))).toBe('a\nbc');
  });
});

describe('trim', () => {
  it('trims both ends', () => {
    expect(trim(params('  a b \n'))).toBe('a b');
  });
});

it.each([null, undefined, 7, ['a']])('leaves %j to the validator', (value) => {
  expect(toCleanText(params(value))).toBe(value);
  expect(trim(params(value))).toBe(value);
});
