import type { ExecutionContext } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { AccessResource } from '../../../src/iam/decorators/access-resource.decorator';

type Factory = (name: string, ctx: ExecutionContext) => unknown;

class Controller {
  route(@AccessResource('academies') _access: unknown) {}
}

const read = (request: object) => {
  const [arg] = Object.values(
    Reflect.getMetadata(ROUTE_ARGS_METADATA, Controller, 'route') as Record<
      string,
      { factory: Factory; data: string }
    >,
  );
  return arg?.factory(arg.data, {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext);
};

describe('@AccessResource', () => {
  it('returns the resource the guard loaded', () => {
    const academies = { academy: { id: 'academy-1' }, role: null };

    expect(read({ access: { academies } })).toBe(academies);
  });

  it('throws when the route does not declare `access`', () => {
    expect(() => read({ access: {} })).toThrow(/Missing `access.academies`/);
  });
});
