import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import type { ApiAppTokens } from '../../src/storage/app-tokens';
import { errorWith } from '../helpers/error-with';

process.env.UPLOADS_API_URL = 'http://uploads.test/';

describe('UploadsAdapter', () => {
  const tokens = { signFor: jest.fn(() => 'app-token') };
  let fetchMock: jest.SpyInstance;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { UploadsAdapter } = require('../../src/storage/uploads.adapter') as {
    UploadsAdapter: typeof import('../../src/storage/uploads.adapter').UploadsAdapter;
  };
  const adapter = new UploadsAdapter(tokens as unknown as ApiAppTokens);
  const request = {
    user_id: 'user-1',
    purpose: 'avatar' as const,
    type: 'image' as const,
    at: new Date(),
    ids: ['a'],
  };

  const answer = (status: number, body?: unknown) =>
    fetchMock.mockResolvedValue(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
      }),
    );

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('calls the upload service with an app token and a time limit', async () => {
    answer(204);

    await adapter.release(['a'], new Date('2026-08-01T00:00:00.000Z'));

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://uploads.test/internal/files/release');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer app-token' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init.body as string)).toEqual({
      ids: ['a'],
      at: '2026-08-01T00:00:00.000Z',
    });
    expect(tokens.signFor).toHaveBeenCalledWith('uploads');
  });

  it('sends an image with its id and name', async () => {
    answer(201, { id: 'id-1', url: 'u' });

    await expect(
      adapter.uploadImage('id-1', {
        buffer: Buffer.from('x'),
        originalname: 'صورة.png',
        size: 1,
      }),
    ).resolves.toEqual({ id: 'id-1', url: 'u' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const form = init.body as FormData;
    expect([form.get('id'), form.get('name')]).toEqual(['id-1', 'صورة.png']);
    expect(init.headers).not.toHaveProperty('Content-Type');
  });

  it('turns the expiry of a playback link into a date', async () => {
    answer(200, { url: 'u', expires_at: '2026-08-01T00:00:00.000Z' });

    await expect(adapter.signPlaybackUrl('a')).resolves.toEqual({
      url: 'u',
      expires_at: new Date('2026-08-01T00:00:00.000Z'),
    });
  });

  it.each([
    ErrorCode.UNSUPPORTED_FILE_TYPE,
    ErrorCode.FILE_NOT_FOUND,
    ErrorCode.FILE_ALREADY_USED,
  ])('passes %s on', async (error) => {
    answer(400, { error });

    await expect(adapter.claim(request)).rejects.toThrow(errorWith(error));
  });

  it.each([
    [401, { error: ErrorCode.UNAUTHORIZED }],
    [500, { error: ErrorCode.INTERNAL_ERROR }],
    [502, undefined],
  ])('answers that it is unavailable for a %i', async (status, body) => {
    answer(status, body);

    await expect(adapter.claim(request)).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE),
    );
  });

  it('answers that it is unavailable when the call fails or times out', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));

    await expect(adapter.claim(request)).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE),
    );
  });
});
