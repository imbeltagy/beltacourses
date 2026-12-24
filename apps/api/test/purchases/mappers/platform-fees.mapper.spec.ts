import { PlatformFeesMapper } from '../../../src/purchases/mappers/platform-fees.mapper';

describe('PlatformFeesMapper', () => {
  it('shows the two fees', () => {
    expect({
      ...PlatformFeesMapper.toDto({ teacher: 20, academy: 0 }),
    }).toEqual({ teacher: 20, academy: 0 });
  });
});
