import { SetMetadata, applyDecorators } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

export const RATE_LIMIT_ENABLED_KEY = 'isRateLimitEnabled';
export const RATE_LIMIT_OPTIONS_KEY = 'rateLimitOptions';

export interface RateLimitOptions {
  limit: number;
  ttl: number;
  /**
   * When true, enforces `limit` per authenticated user ID via UserRateLimitInterceptor
   * while TargetedThrottlerGuard applies `ipLimit ?? limit` at the IP layer before auth.
   */
  userScoped?: boolean;
  ipLimit?: number;
}

/**
 * Opts an endpoint into targeted rate limiting via TargetedThrottlerGuard
 * without modifying route auth guards or breaking isolated controller unit tests.
 */
export function RateLimit(options: RateLimitOptions) {
  return applyDecorators(
    SetMetadata(RATE_LIMIT_ENABLED_KEY, true),
    SetMetadata(RATE_LIMIT_OPTIONS_KEY, options),
    Throttle({ default: { limit: options.ipLimit ?? options.limit, ttl: options.ttl } }),
  );
}
