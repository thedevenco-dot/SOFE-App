import * as crypto from 'node:crypto';
import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectThrottlerStorage, type ThrottlerStorage } from '@nestjs/throttler';
import { ERROR_CODES } from '@sofe/shared';
import type { Observable } from 'rxjs';
import { RATE_LIMIT_OPTIONS_KEY, type RateLimitOptions } from '../decorators/rate-limit.decorator';

interface RequestWithUser {
  user?: {
    _id?: { toString(): string } | string;
    userId?: string;
  };
}

interface ResponseWithHeader {
  header?: (name: string, value: string | number) => void;
  setHeader?: (name: string, value: string | number) => void;
}

/**
 * Enforces per-authenticated-user rate limiting after auth guards run
 * for endpoints opted into `userScoped: true` (e.g. quiz submissions).
 */
@Injectable()
export class UserRateLimitInterceptor implements NestInterceptor {
  constructor(
    @InjectThrottlerStorage() private readonly storage: ThrottlerStorage,
    private readonly reflector: Reflector,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(
      RATE_LIMIT_OPTIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options?.userScoped || context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const response = http.getResponse<ResponseWithHeader>();
    const userId = request.user?._id?.toString() || request.user?.userId;

    if (!userId) {
      return next.handle();
    }

    const rawKey = `${context.getClass().name}-${context.getHandler().name}-user-${userId}`;
    const key = crypto.createHash('sha256').update(rawKey).digest('hex');

    const record = await this.storage.increment(
      key,
      options.ttl,
      options.limit,
      options.ttl,
      'user',
    );

    const setHeader = (name: string, value: string | number) => {
      if (typeof response.header === 'function') {
        response.header(name, value);
      } else if (typeof response.setHeader === 'function') {
        response.setHeader(name, value);
      }
    };

    if (record.isBlocked) {
      setHeader('Retry-After-user', record.timeToBlockExpire);
      throw new HttpException(
        {
          code: ERROR_CODES.RATE_LIMITED,
          message: 'Too many requests, please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    setHeader('X-RateLimit-Limit-user', options.limit);
    setHeader('X-RateLimit-Remaining-user', Math.max(0, options.limit - record.totalHits));
    setHeader('X-RateLimit-Reset-user', record.timeToExpire);

    return next.handle();
  }
}
