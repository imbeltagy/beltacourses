import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerRequest } from '@nestjs/throttler';

/** What the guard reads from a request. */
type SignedInRequest = { user?: { id: string } | null };

export type CallerLimit = {
  /** Routes with the same name share the limit. */
  name: string;
  limit: number;
  ttl: number; // In milliseconds
};

/** One limit per caller, shared by every route it is on. Runs after `AuthGuard`. */
@Injectable()
export abstract class CallerThrottlerGuard extends ThrottlerGuard {
  protected abstract readonly callerLimit: CallerLimit;

  protected override handleRequest(
    request: ThrottlerRequest,
  ): Promise<boolean> {
    const { limit, ttl } = this.callerLimit;
    return super.handleRequest({ ...request, limit, ttl, blockDuration: ttl });
  }

  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const { user } = req as SignedInRequest;
    if (!user) throw new Error('This guard needs a signed-in route');
    return Promise.resolve(user.id);
  }

  protected override generateKey(_: unknown, callerId: string): string {
    return `${this.callerLimit.name}:${callerId}`;
  }
}
