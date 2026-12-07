import { ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerModuleOptions,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import { ERROR_CODES } from '@sofe/shared';
import { RATE_LIMIT_ENABLED_KEY } from '../decorators/rate-limit.decorator';

/**
 * Enforces throttling exclusively on routes decorated with @RateLimit(...)
 * so catalog browsing, lesson playback tokens, and progress tracking are unaffected.
 */
@Injectable()
export class TargetedThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
  ) {
    super(options, storageService, reflector);
  }

  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const isRateLimited = this.reflector.getAllAndOverride<boolean>(RATE_LIMIT_ENABLED_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!isRateLimited) {
      return true;
    }

    return super.canActivate(context);
  }

  protected override async throwThrottlingException(
    _context: ExecutionContext,
    _throttlerLimitDetail: ThrottlerLimitDetail,
  ): Promise<void> {
    throw new HttpException(
      {
        code: ERROR_CODES.RATE_LIMITED,
        message: 'Too many requests, please try again later.',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
