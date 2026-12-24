import type { Provider } from '@nestjs/common';
import { AppTokens } from '@repo/backend/app-token';
import { UPLOADS_APP_TOKEN_SECRET } from './auth.constants';

export const appTokensProvider: Provider = {
  provide: AppTokens,
  useFactory: () => {
    if (!UPLOADS_APP_TOKEN_SECRET) {
      throw new Error(
        'Missing required environment variables: UPLOADS_APP_TOKEN_SECRET',
      );
    }
    return new AppTokens('uploads', UPLOADS_APP_TOKEN_SECRET);
  },
};
