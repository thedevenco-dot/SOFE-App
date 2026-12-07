import * as crypto from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { FirebaseService } from './firebase.service';

describe('FirebaseService security hardening', () => {
  const { privateKey: rsaPem } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });

  function makeConfigService(values: Record<string, string | undefined>): ConfigService {
    return {
      get: jest.fn((key: string, defaultValue?: string) => {
        const val = values[key];
        return val !== undefined ? val : defaultValue;
      }),
    } as unknown as ConfigService;
  }

  function makeUnsignedJwt(payload: Record<string, unknown>): string {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${header}.${body}.unsigned-sig`;
  }

  afterAll(async () => {
    await Promise.all(
      admin.apps.filter((app): app is admin.app.App => Boolean(app)).map((app) => app.delete()),
    );
  });

  it('rejects mock-token-* in NODE_ENV=production', async () => {
    const service = new FirebaseService(
      makeConfigService({
        NODE_ENV: 'production',
        APP_ENV: 'prod',
        FIREBASE_PROJECT_ID: 'sofe-prod-project',
        FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
        FIREBASE_PRIVATE_KEY: rsaPem.replace(/\n/g, '\\n'),
      }),
    );

    await expect(service.verifyIdToken('mock-token-learner-1')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects test-token-* in NODE_ENV=production', async () => {
    const service = new FirebaseService(
      makeConfigService({
        NODE_ENV: 'production',
        APP_ENV: 'prod',
        FIREBASE_PROJECT_ID: 'sofe-prod-project',
        FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
        FIREBASE_PRIVATE_KEY: rsaPem.replace(/\n/g, '\\n'),
      }),
    );

    await expect(service.verifyIdToken('test-token-learner-1')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects mock tokens, test tokens, and unsigned JWTs when NODE_ENV=production even if APP_ENV=dev', async () => {
    const service = new FirebaseService(
      makeConfigService({
        NODE_ENV: 'production',
        APP_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sofe-prod-project',
        FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
        FIREBASE_PRIVATE_KEY: rsaPem.replace(/\n/g, '\\n'),
      }),
    );

    await expect(service.verifyIdToken('mock-token-bypass')).rejects.toThrow(UnauthorizedException);
    await expect(service.verifyIdToken('test-token-bypass')).rejects.toThrow(UnauthorizedException);
    await expect(
      service.verifyIdToken(makeUnsignedJwt({ user_id: 'attacker-uid', email: 'a@b.com' })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects unsigned JWTs in NODE_ENV=production', async () => {
    const service = new FirebaseService(
      makeConfigService({
        NODE_ENV: 'production',
        APP_ENV: 'prod',
        FIREBASE_PROJECT_ID: 'sofe-prod-project',
        FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
        FIREBASE_PRIVATE_KEY: rsaPem.replace(/\n/g, '\\n'),
      }),
    );

    const unsignedToken = makeUnsignedJwt({ sub: 'attacker-uid', email: 'attacker@example.com' });
    await expect(service.verifyIdToken(unsignedToken)).rejects.toThrow(UnauthorizedException);
  });

  it('fails startup safely in production when service-account credentials are missing or invalid', () => {
    expect(
      () =>
        new FirebaseService(
          makeConfigService({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
            FIREBASE_PROJECT_ID: 'sofe-prod-project',
          }),
        ),
    ).toThrow(/Firebase Admin service account credentials/);

    expect(
      () =>
        new FirebaseService(
          makeConfigService({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
            FIREBASE_PROJECT_ID: 'sofe-prod-project',
            FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
            FIREBASE_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----',
          }),
        ),
    ).toThrow(/Firebase Admin service account credentials/);

    expect(
      () =>
        new FirebaseService(
          makeConfigService({
            NODE_ENV: 'production',
            APP_ENV: 'prod',
            FIREBASE_PROJECT_ID: 'sofe-prod-project',
            FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
            FIREBASE_PRIVATE_KEY:
              '-----BEGIN PRIVATE KEY-----\ninvalid-key-body\n-----END PRIVATE KEY-----',
          }),
        ),
    ).toThrow();
  });

  it('continues to allow mock/test tokens in non-production test and development environments', async () => {
    const testService = new FirebaseService(
      makeConfigService({
        NODE_ENV: 'test',
        APP_ENV: 'dev',
        FIREBASE_PROJECT_ID: 'sofe-test',
      }),
    );

    await expect(testService.verifyIdToken('test-token-learner-99')).resolves.toMatchObject({
      uid: 'learner-99',
    });
    await expect(testService.verifyIdToken('mock-token-learner-100')).resolves.toMatchObject({
      uid: 'learner-100',
    });
  });
});
