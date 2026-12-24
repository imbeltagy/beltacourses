import { Injectable } from '@nestjs/common';
import { AppTokens } from '@repo/backend/app-token';
import { UPLOADS_APP_TOKEN_SECRET } from './storage.constants';

/** The API's side of the pair it forms with the upload service. */
@Injectable()
export class ApiAppTokens extends AppTokens {
  constructor() {
    if (!UPLOADS_APP_TOKEN_SECRET) {
      throw new Error(
        'Missing required environment variables: UPLOADS_APP_TOKEN_SECRET',
      );
    }
    super('api', UPLOADS_APP_TOKEN_SECRET);
  }
}
