import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateAcademyDto } from '../../../../src/academies/dto/request/create-academy.dto';
import { UpdateAcademyDto } from '../../../../src/academies/dto/request/update-academy.dto';
import { CreateUserDto } from '../../../../src/iam/dto/request/create-user.dto';
import { RegisterAcademyDto } from '../../../../src/iam/dto/request/register-academy.dto';
import { UpdateMyProfileDto } from '../../../../src/iam/dto/request/update-my-profile.dto';
import { UpdateUserDto } from '../../../../src/iam/dto/request/update-user.dto';

const LONGEST_TEXT = `${'a'.repeat(499)}\n${'b'.repeat(500)}`;

describe('line breaks of a multipart form', () => {
  it.each<[string, new () => object, string]>([
    ['CreateAcademyDto', CreateAcademyDto, 'description'],
    ['UpdateAcademyDto', UpdateAcademyDto, 'description'],
    ['RegisterAcademyDto', RegisterAcademyDto, 'academy_description'],
    ['CreateUserDto', CreateUserDto, 'bio'],
    ['UpdateUserDto', UpdateUserDto, 'bio'],
    ['UpdateMyProfileDto', UpdateMyProfileDto, 'bio'],
  ])('%s counts each one as one character', (_, dto, field) => {
    const body = plainToInstance(dto, {
      [field]: LONGEST_TEXT.replace('\n', '\r\n'),
    });

    expect(body).toHaveProperty(field, LONGEST_TEXT);
    expect(validateSync(body).map(({ property }) => property)).not.toContain(
      field,
    );
  });
});
