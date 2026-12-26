import type { IamPrismaService } from '../../../src/iam/prisma/iam-prisma.service';
import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { AcademyAccessResolver } from '../../../src/iam/access/academy-access.resolver';

describe('AcademyAccessResolver', () => {
  let findUnique: jest.Mock;
  let resolver: AcademyAccessResolver;

  beforeEach(() => {
    findUnique = jest.fn();
    resolver = new AcademyAccessResolver({
      client: { academy: { findUnique } },
    } as unknown as IamPrismaService);
  });

  it('returns the academy apart from the role of the caller', async () => {
    findUnique.mockResolvedValue({
      id: 'academy-1',
      logo: null,
      members: [{ role: AcademyRole.teacher }],
    });

    await expect(resolver.resolve('academy-1', 'user-1')).resolves.toEqual({
      academy: { id: 'academy-1', logo: null },
      role: AcademyRole.teacher,
    });
  });

  it('looks only at an active membership of the caller', async () => {
    findUnique.mockResolvedValue({ id: 'academy-1', members: [] });

    const access = await resolver.resolve('academy-1', 'user-1');

    expect(access?.role).toBeNull();
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'academy-1' },
      include: {
        members: {
          where: { user_id: 'user-1', deleted_at: null },
          select: { role: true },
        },
      },
    });
  });

  it('returns null for an unknown academy', async () => {
    findUnique.mockResolvedValue(null);

    await expect(resolver.resolve('academy-1', 'user-1')).resolves.toBeNull();
  });
});
