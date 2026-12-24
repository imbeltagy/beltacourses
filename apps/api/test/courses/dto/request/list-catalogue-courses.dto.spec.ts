import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ListCatalogueCoursesQueryDto } from '../../../../src/courses/dto/request/list-catalogue-courses.dto';

const invalid = (query: object) =>
  validateSync(plainToInstance(ListCatalogueCoursesQueryDto, query)).map(
    ({ property }) => property,
  );

describe('ListCatalogueCoursesQueryDto', () => {
  it.each([
    {},
    { price_min: '0', price_max: '0' },
    { price_min: '100', price_max: '2000' },
    { price_max: '50' },
    { published_from: '2026-01-01', published_to: '2026-01-01' },
    { published_to: '2026-01-01' },
  ])('accepts %j', (query) => {
    expect(invalid(query)).toEqual([]);
  });

  it.each([
    [{ price_min: '200', price_max: '100' }, 'price_max'],
    [{ price_min: '-1' }, 'price_min'],
    [{ price_min: '1.5' }, 'price_min'],
    [{ published_from: '2026-02-30' }, 'published_from'],
    [{ published_from: '2026-01-01T10:00:00Z' }, 'published_from'],
    [
      { published_from: '2026-02-02', published_to: '2026-02-01' },
      'published_to',
    ],
    [{ author_id: 'x' }, 'author_id'],
    [{ limit: '101' }, 'limit'],
  ])('refuses %j', (query, property) => {
    expect(invalid(query)).toEqual([property]);
  });
});

it('reads a blank filter as not given', () => {
  const blank = {
    price_min: '',
    price_max: '',
    published_from: '',
    published_to: '',
    author_id: '',
    academy_id: '',
  };
  const query = plainToInstance(ListCatalogueCoursesQueryDto, blank);

  expect(validateSync(query)).toEqual([]);
  expect(Object.values({ ...query, page: undefined, limit: undefined })).toEqual(
    Array(8).fill(undefined),
  );
});
