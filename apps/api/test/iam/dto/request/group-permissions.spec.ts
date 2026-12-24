import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateGroupDto } from '../../../../src/iam/dto/request/create-group.dto';
import { UpdateGroupDto } from '../../../../src/iam/dto/request/update-group.dto';

describe('group permissions', () => {
  it.each([
    ['CreateGroupDto', CreateGroupDto],
    ['UpdateGroupDto', UpdateGroupDto],
  ])('%s refuses a repeated permission', async (_, dto) => {
    const body = {
      name: 'Support',
      permissions: ['users:read', 'academies:read'],
    };
    const repeated = { ...body, permissions: ['users:read', 'users:read'] };

    await expect(validate(plainToInstance(dto, body))).resolves.toEqual([]);
    const [error] = await validate(plainToInstance(dto, repeated));
    expect(error?.constraints).toHaveProperty('arrayUnique');
  });
});
