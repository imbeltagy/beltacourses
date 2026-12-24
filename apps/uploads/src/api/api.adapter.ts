import { Injectable } from '@nestjs/common';
import { AppTokens } from '@repo/backend/app-token';
import { API_DOMAIN } from '@repo/backend/auth';

/** Delivering may hand many waiting events back to this service. */
const DELIVERY_TIMEOUT_MS = 60_000;

/** What this service asks the API. */
@Injectable()
export class ApiAdapter {
  constructor(private readonly tokens: AppTokens) {
    if (!API_DOMAIN) {
      throw new Error('Missing required environment variables: API_DOMAIN');
    }
  }

  /** Throws unless every event the API had waiting is handled now. */
  async deliverWaitingEvents(): Promise<void> {
    const response = await fetch(`${API_DOMAIN}/internal/events/deliver`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.tokens.signFor('api')}` },
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`The API answered ${response.status} ${body}`);
    }
  }
}
