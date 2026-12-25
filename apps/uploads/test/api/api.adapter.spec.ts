import { DOMAIN } from '../helpers/auth-env';
import type { AppTokens } from '@repo/backend/app-token';
import { ApiAdapter } from '../../src/api/api.adapter';

describe('ApiAdapter', () => {
  const tokens = { signFor: jest.fn(() => 'app-token') };
  const adapter = new ApiAdapter(tokens as unknown as AppTokens);

  afterEach(() => jest.restoreAllMocks());

  it('asks the API to deliver, with an app token and a time limit', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    await adapter.deliverWaitingEvents();

    expect(fetchMock).toHaveBeenCalledWith(
      `${DOMAIN}/internal/events/deliver`,
      {
        method: 'POST',
        headers: { Authorization: 'Bearer app-token' },
        signal: expect.any(AbortSignal) as AbortSignal,
      },
    );
    expect(tokens.signFor).toHaveBeenCalledWith('api');
  });

  it('throws when the API cannot say that all arrived', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 503 }));

    await expect(adapter.deliverWaitingEvents()).rejects.toThrow('503');
  });
});
