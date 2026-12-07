import {
  Controller,
  ExecutionContext,
  HttpCode,
  HttpException,
  Module,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, type ThrottlerStorage } from '@nestjs/throttler';
import { lastValueFrom, of } from 'rxjs';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { AdminAuthService } from '../../admin/admin-auth.service';
import { FirebaseService } from '../../auth/firebase/firebase.service';
import { CryptoService } from '../crypto/crypto.service';
import { TotpService } from '../crypto/totp.service';
import { RateLimit } from '../decorators/rate-limit.decorator';
import { AllExceptionsFilter } from '../filters/all-exceptions.filter';
import { AdminAuthGuard } from '../guards/admin-auth.guard';
import { TargetedThrottlerGuard } from '../guards/targeted-throttler.guard';
import { UserRateLimitInterceptor } from '../interceptors/user-rate-limit.interceptor';
import { resolveMongoConnectionOptions } from '../../database/database.module';
import { AdminUserDocument } from '../../database/schemas/admin-user.schema';
import type { Model } from 'mongoose';

@Controller('proxy-test')
class ProxyRateLimitTestController {
  @RateLimit({ limit: 3, ttl: 60_000 })
  @Post('ip')
  @HttpCode(200)
  hitIp() {
    return { ok: true };
  }
}

describe('Phase 4.2A.1 Defense-in-Depth & Proxy Rate-Limiting Tests', () => {
  function makeConfig(values: Record<string, string | number | undefined>): ConfigService {
    return {
      get: jest.fn((key: string, defaultValue?: unknown) => {
        const val = values[key];
        return val !== undefined ? val : defaultValue;
      }),
    } as unknown as ConfigService;
  }

  describe('M2: CryptoService & DatabaseModule standalone production checks', () => {
    it('fails fast in CryptoService when production secrets are missing or dev defaults (without leaking values)', () => {
      const sentinelSecret = 'dev-admin-jwt-secret-key-32chars-min!';
      expect(
        () =>
          new CryptoService(
            makeConfig({
              NODE_ENV: 'production',
              APP_ENV: 'prod',
            }),
          ),
      ).toThrow(/FIELD_ENCRYPTION_KEY/);

      try {
        new CryptoService(
          makeConfig({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
            FIELD_ENCRYPTION_KEY: 'a'.repeat(32),
            ADMIN_JWT_SECRET: sentinelSecret,
          }),
        );
        fail('Expected CryptoService to throw for dev ADMIN_JWT_SECRET');
      } catch (err) {
        expect((err as Error).message).toContain('ADMIN_JWT_SECRET');
        expect((err as Error).message).not.toContain(sentinelSecret);
      }

      // APP_ENV=prod even with NODE_ENV=development fails closed
      expect(
        () =>
          new CryptoService(
            makeConfig({
              NODE_ENV: 'development',
              APP_ENV: 'prod',
              FIELD_ENCRYPTION_KEY: 'a'.repeat(32),
            }),
          ),
      ).toThrow(/ADMIN_JWT_SECRET/);
    });

    it('preserves CryptoService dev defaults in development/test', () => {
      const devCrypto = new CryptoService(makeConfig({ NODE_ENV: 'test', APP_ENV: 'dev' }));
      const token = devCrypto.signToken({ adminId: 'a1' });
      expect(devCrypto.verifyToken(token)).toMatchObject({ adminId: 'a1' });
    });

    it('fails fast in resolveMongoConnectionOptions in production without exposing URI secrets', () => {
      const secretUri = 'mongodb+srv://user:supersecret@cluster.example.net/sofe_dev';
      expect(() =>
        resolveMongoConnectionOptions(
          makeConfig({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
          }),
        ),
      ).toThrow(/MONGODB_URI/);

      try {
        resolveMongoConnectionOptions(
          makeConfig({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
            MONGODB_URI: secretUri,
            MONGODB_DB_NAME: 'sofe_prod',
          }),
        );
        fail('Expected resolveMongoConnectionOptions to reject sofe_dev URI');
      } catch (err) {
        expect((err as Error).message).toContain('MONGODB_URI');
        expect((err as Error).message).not.toContain('supersecret');
      }

      expect(
        resolveMongoConnectionOptions(makeConfig({ NODE_ENV: 'test', APP_ENV: 'dev' })),
      ).toMatchObject({
        uri: 'mongodb://127.0.0.1:27017/sofe_dev',
        dbName: 'sofe_dev',
      });
    });
  });

  describe('H1: AdminAuthService & AdminAuthGuard unified production detection', () => {
    it('rejects test-admin: tokens in AdminAuthService.createSession under NODE_ENV=production or APP_ENV=prod', async () => {
      const mockFirebase = {
        verifyIdToken: jest.fn().mockRejectedValue(new Error('invalid firebase token')),
      } as unknown as FirebaseService;
      const mockAdminModel = {} as Model<AdminUserDocument>;
      const mockCrypto = new CryptoService(makeConfig({ NODE_ENV: 'test', APP_ENV: 'dev' }));
      const mockTotp = {} as TotpService;

      const prodService = new AdminAuthService(
        mockAdminModel,
        mockCrypto,
        mockTotp,
        mockFirebase,
        makeConfig({ NODE_ENV: 'production', APP_ENV: 'prod' }),
      );
      await expect(prodService.createSession('test-admin:admin@sofe.org')).rejects.toThrow();

      const appEnvProdService = new AdminAuthService(
        mockAdminModel,
        mockCrypto,
        mockTotp,
        mockFirebase,
        makeConfig({ NODE_ENV: 'development', APP_ENV: 'prod' }),
      );
      await expect(appEnvProdService.createSession('test-admin:admin@sofe.org')).rejects.toThrow();
      expect(mockFirebase.verifyIdToken).toHaveBeenCalledTimes(2);
    });

    it('rejects test-admin: tokens in AdminAuthGuard under NODE_ENV=production or APP_ENV=prod', async () => {
      const reflector = new Reflector();
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
      const mockAdminModel = {} as Model<AdminUserDocument>;
      const devCrypto = new CryptoService(makeConfig({ NODE_ENV: 'test', APP_ENV: 'dev' }));

      const makeContext = () =>
        ({
          switchToHttp: () => ({
            getRequest: () => ({ headers: { authorization: 'Bearer test-admin:admin@sofe.org' } }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        }) as unknown as ExecutionContext;

      const prodGuard = new AdminAuthGuard(
        reflector,
        mockAdminModel,
        devCrypto,
        makeConfig({ NODE_ENV: 'production', APP_ENV: 'prod' }),
      );
      await expect(prodGuard.canActivate(makeContext())).rejects.toThrow(/Invalid or expired/);

      const appEnvProdGuard = new AdminAuthGuard(
        reflector,
        mockAdminModel,
        devCrypto,
        makeConfig({ NODE_ENV: 'development', APP_ENV: 'prod' }),
      );
      await expect(appEnvProdGuard.canActivate(makeContext())).rejects.toThrow(
        /Invalid or expired/,
      );
    });
  });

  describe('M1: Proxy trust boundary & UserRateLimitInterceptor', () => {
    it('enforces per-user quota in UserRateLimitInterceptor regardless of IP', async () => {
      const hits = new Map<string, number>();
      const mockStorage: ThrottlerStorage = {
        increment: jest.fn(async (key: string, ttl: number, limit: number) => {
          const count = (hits.get(key) ?? 0) + 1;
          hits.set(key, count);
          return {
            totalHits: count,
            timeToExpire: Math.ceil(ttl / 1000),
            isBlocked: count > limit,
            timeToBlockExpire: count > limit ? Math.ceil(ttl / 1000) : 0,
          };
        }),
      };
      const reflector = new Reflector();
      jest
        .spyOn(reflector, 'getAllAndOverride')
        .mockReturnValue({ limit: 2, ttl: 60_000, userScoped: true, ipLimit: 60 });

      const interceptor = new UserRateLimitInterceptor(mockStorage, reflector);
      const makeCtx = (userId: string) =>
        ({
          getType: () => 'http',
          getHandler: () => ({ name: 'submitQuiz' }),
          getClass: () => ({ name: 'LessonsController' }),
          switchToHttp: () => ({
            getRequest: () => ({ user: { _id: { toString: () => userId } } }),
            getResponse: () => ({ header: jest.fn() }),
          }),
        }) as unknown as ExecutionContext;

      // User A hits limit on 3rd attempt
      await lastValueFrom(
        await interceptor.intercept(makeCtx('user-a'), { handle: () => of('ok') }),
      );
      await lastValueFrom(
        await interceptor.intercept(makeCtx('user-a'), { handle: () => of('ok') }),
      );
      await expect(
        interceptor.intercept(makeCtx('user-a'), { handle: () => of('ok') }),
      ).rejects.toThrow(HttpException);

      // User B still has full independent quota
      const resB = await lastValueFrom(
        await interceptor.intercept(makeCtx('user-b'), { handle: () => of('ok') }),
      );
      expect(resB).toBe('ok');
    });

    it('blocks spoofed X-Forwarded-For bypass when TRUST_PROXY_HOPS=0 (direct/unproxied)', async () => {
      @Module({
        imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 30 }])],
        controllers: [ProxyRateLimitTestController],
        providers: [
          {
            provide: ConfigService,
            useValue: makeConfig({
              NODE_ENV: 'production',
              APP_ENV: 'prod',
              TRUST_PROXY_HOPS: 0,
              CORS_ORIGINS: 'https://app.sofe.example.com',
            }),
          },
          { provide: APP_GUARD, useClass: TargetedThrottlerGuard },
          { provide: APP_FILTER, useClass: AllExceptionsFilter },
        ],
      })
      class UnproxiedTestModule {}

      const mod = await Test.createTestingModule({ imports: [UnproxiedTestModule] }).compile();
      const app = mod.createNestApplication();
      configureApp(app);
      await app.init();

      try {
        const server = app.getHttpServer();
        for (let i = 1; i <= 3; i += 1) {
          await request(server)
            .post('/api/v1/proxy-test/ip')
            .set('X-Forwarded-For', `203.0.113.${i}`)
            .expect(200);
        }

        // 4th request with a fresh spoofed X-Forwarded-For IP still hits socket IP bucket -> 429
        const blocked = await request(server)
          .post('/api/v1/proxy-test/ip')
          .set('X-Forwarded-For', '203.0.113.99')
          .expect(429);
        expect(blocked.body.error.code).toBe('RATE_LIMITED');
      } finally {
        await app.close();
      }
    });
  });
});
