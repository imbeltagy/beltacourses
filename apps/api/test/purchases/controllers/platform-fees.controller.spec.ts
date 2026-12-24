import { validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  AUTH_OPTIONS_KEY,
  MODERATOR_ROLES,
} from '../../../src/iam/constants/auth.constants';
import { PlatformFeesController } from '../../../src/purchases/controllers/platform-fees.controller';
import { UpdatePlatformFeesDto } from '../../../src/purchases/dto/request/update-platform-fees.dto';

const authOf = (route: object): unknown =>
  Reflect.getMetadata(AUTH_OPTIONS_KEY, route);

describe('platform fees routes', () => {
  const { get, update } = PlatformFeesController.prototype;

  it.each([
    ['get', get, 'fees:read'],
    ['update', update, 'fees:update'],
  ])('%s is for admins with %s', (_, route, permissions) => {
    expect(authOf(route)).toEqual({ roles: MODERATOR_ROLES, permissions });
  });

  it.each([
    [{}, []],
    [{ teacher: 0, academy: 100 }, []],
    [{ teacher: 101 }, ['teacher']],
    [{ academy: -1 }, ['academy']],
    [{ academy: 2.5 }, ['academy']],
    [{ teacher: null }, ['teacher']],
    [{ teacher: '20' }, ['teacher']],
  ])('%j has the errors %j', (body, properties) => {
    const errors = validateSync(plainToInstance(UpdatePlatformFeesDto, body));

    expect(errors.map(({ property }) => property)).toEqual(properties);
  });
});
