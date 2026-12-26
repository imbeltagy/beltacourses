import { IamPrismaService } from '../../../src/iam/prisma/iam-prisma.service';

jest.mock('../../../src/iam/prisma/iam-prisma.constants', () => ({}));

describe('IamPrismaService', () => {
  it('fails the start without its own url', () => {
    expect(() => new IamPrismaService()).toThrow('IAM_DATABASE_URL');
  });
});
