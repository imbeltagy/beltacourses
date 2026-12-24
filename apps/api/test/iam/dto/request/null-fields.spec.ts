import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateUserDto } from '../../../../src/iam/dto/request/create-user.dto';
import { UpdateGroupDto } from '../../../../src/iam/dto/request/update-group.dto';
import { UpdateMyProfileDto } from '../../../../src/iam/dto/request/update-my-profile.dto';
import { UpdateUserDto } from '../../../../src/iam/dto/request/update-user.dto';

const newUser = { email: 'student@beltacourses.com', name: 'Jane Doe' };

async function invalidFields(
  dto: new () => object,
  body: Record<string, unknown>,
): Promise<string[]> {
  const errors = await validate(plainToInstance(dto, body));
  return errors.map(({ property }) => property);
}

describe('fields the database requires', () => {
  it.each([
    ['UpdateUserDto', UpdateUserDto, {}, 'name'],
    ['UpdateMyProfileDto', UpdateMyProfileDto, {}, 'name'],
    ['UpdateGroupDto', UpdateGroupDto, {}, 'name'],
    ['UpdateGroupDto', UpdateGroupDto, {}, 'permissions'],
    ['CreateUserDto', CreateUserDto, newUser, 'role'],
  ])('%s refuses a null field but not a missing one', async (...row) => {
    const [, dto, body, field] = row;

    await expect(invalidFields(dto, body)).resolves.toEqual([]);
    await expect(
      invalidFields(dto, { ...body, [field]: null }),
    ).resolves.toEqual([field]);
  });
});
