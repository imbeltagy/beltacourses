import { PrismaPg } from '@prisma/adapter-pg';
import { createPgAdapter } from '../../src/prisma';

jest.mock('@prisma/adapter-pg', () => ({ PrismaPg: jest.fn() }));

describe('createPgAdapter', () => {
  it('names the variable that is missing', () => {
    expect(() => createPgAdapter('IAM_DATABASE_URL', undefined)).toThrow(
      'Missing required environment variables: IAM_DATABASE_URL',
    );
  });

  it('uses the schema of the url, for raw queries too', () => {
    const url = 'postgresql://localhost:5432/postgres?schema=iam';

    createPgAdapter('IAM_DATABASE_URL', url);

    expect(PrismaPg).toHaveBeenCalledWith(
      { connectionString: url, options: '-c search_path=iam' },
      { schema: 'iam' },
    );
  });

  it('leaves the default schema of a url without one', () => {
    const url = 'postgresql://localhost:5432/iam';

    createPgAdapter('IAM_DATABASE_URL', url);

    expect(PrismaPg).toHaveBeenCalledWith(
      { connectionString: url, options: undefined },
      { schema: undefined },
    );
  });
});
