import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ApiAppTokens } from '../app-tokens';

/** For the routes only the upload service calls. */
@Injectable()
export class UploadsAppGuard implements CanActivate {
  constructor(private readonly tokens: ApiAppTokens) {}

  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<Request>();
    this.tokens.assertFrom('uploads', headers.authorization);
    return true;
  }
}
