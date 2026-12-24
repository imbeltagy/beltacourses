import {
  isEmptyLecture,
  missingRequirements,
} from '../../../src/courses/utils/publish-requirements.util';

const ready = {
  price_cents: 0,
  lectures: { count: 1, empty_ids: [] },
  lacks_profit_share: false,
};

describe('missingRequirements', () => {
  it('asks nothing of a free course with a lecture', () => {
    expect(missingRequirements(ready)).toEqual([]);
  });

  it('tells everything that is missing at once', () => {
    expect(
      missingRequirements({
        price_cents: null,
        lectures: { count: 0, empty_ids: [] },
        lacks_profit_share: true,
      }),
    ).toEqual(['price', 'lectures', 'profit_share']);
  });

  it('wants every lecture filled', () => {
    expect(
      missingRequirements({
        ...ready,
        lectures: { count: 2, empty_ids: ['lecture-2'] },
      }),
    ).toEqual(['lecture_content']);
  });
});

describe('isEmptyLecture', () => {
  it.each([
    ['', true],
    [' \n\t ', true],
    ['![a](https://cdn/a.png)', false],
  ])('%j is empty: %s', (content, empty) => {
    expect(isEmptyLecture({ content })).toBe(empty);
  });
});
