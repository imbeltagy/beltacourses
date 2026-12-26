jest.mock('@prisma/adapter-pg', () => ({ PrismaPg: jest.fn() }));
jest.mock('../../generated/prisma/client', () => ({ PrismaClient: jest.fn() }));

/* eslint-disable @typescript-eslint/no-require-imports */
const load = (url?: string) => {
  jest.resetModules();
  if (url) process.env.UPLOADS_DATABASE_URL = url;
  else delete process.env.UPLOADS_DATABASE_URL;
  const { PrismaPg } = require('@prisma/adapter-pg') as { PrismaPg: jest.Mock };
  const { DatabaseService } =
    require('../../src/database/database.service') as {
      DatabaseService: new () => object;
    };
  return { PrismaPg, DatabaseService };
};

describe('DatabaseService', () => {
  it('gives the driver the schema of the url', () => {
    const url = 'postgresql://u:p@host/db?schema=uploads';
    const { PrismaPg, DatabaseService } = load(url);

    new DatabaseService();

    expect(PrismaPg).toHaveBeenCalledWith(
      { connectionString: url, options: '-c search_path=uploads' },
      { schema: 'uploads' },
    );
  });

  it('fails the start without a url', () => {
    const { DatabaseService } = load();

    expect(() => new DatabaseService()).toThrow('UPLOADS_DATABASE_URL');
  });
});
