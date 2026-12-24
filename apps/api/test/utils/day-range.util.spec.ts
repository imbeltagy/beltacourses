import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { IsOptionalDay, toDayRange } from '../../src/utils/day-range.util';
import { IsNotBefore } from '../../src/utils/range.util';

class QueryDto {
  @IsOptionalDay()
  from?: string;

  @IsOptionalDay()
  @IsNotBefore('from')
  to?: string;
}

const isValid = (query: object) =>
  validateSync(plainToInstance(QueryDto, query)).length === 0;

describe('a range of days', () => {
  it.each([
    {},
    { from: '', to: '' },
    { to: '2026-01-31' },
    { from: '2026-01-31', to: '2026-01-31' },
  ])('accepts %j', (query) => expect(isValid(query)).toBe(true));

  it.each([
    { from: '2026-02-30' },
    { from: '2026-01-01T10:00:00Z' },
    { from: 'today' },
    { from: '2026-02-01', to: '2026-01-31' },
  ])('refuses %j', (query) => expect(isValid(query)).toBe(false));

  it('holds the whole last day', () => {
    expect(toDayRange('2026-01-01', '2026-01-31')).toEqual({
      gte: new Date('2026-01-01T00:00:00.000Z'),
      lt: new Date('2026-02-01T00:00:00.000Z'),
    });
  });

  it('leaves out the end that is missing', () => {
    expect(toDayRange()).toEqual({ gte: undefined, lt: undefined });
  });
});
