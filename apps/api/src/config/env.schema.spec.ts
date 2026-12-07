import * as crypto from 'node:crypto';
import { validateCorsOrigins, validateEnv } from './env.schema';

describe('env.schema production hardening', () => {
  const { privateKey: rsaPem } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });

  function buildValidProdEnv(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      NODE_ENV: 'production',
      APP_ENV: 'prod',
      PORT: '4000',
      API_BASE_URL: 'https://api.sofe.example.com',
      CORS_ORIGINS: ' https://app.sofe.example.com , https://admin.sofe.example.com ',
      TZ: 'UTC',
      MONGODB_URI: 'mongodb+srv://cluster.example.net/sofe_prod?retryWrites=true',
      MONGODB_DB_NAME: 'sofe_prod',
      FIELD_ENCRYPTION_KEY: crypto.randomBytes(32).toString('base64'),
      ADMIN_JWT_SECRET: crypto.randomBytes(32).toString('hex'),
      FIREBASE_PROJECT_ID: 'sofe-prod-project',
      FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@sofe-prod-project.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: rsaPem.replace(/\n/g, '\\n'),
      MUX_TOKEN_ID: 'prod-token-id-value',
      MUX_TOKEN_SECRET: 'prod-token-secret-value',
      MUX_SIGNING_KEY_ID: 'prod-signing-key-id',
      MUX_SIGNING_PRIVATE_KEY: rsaPem,
      MUX_WEBHOOK_SECRET: 'whsec_prod_valid_secret_value_123456',
      ...overrides,
    };
  }

  it('allows development and test configurations with defaults', () => {
    const devConfig = validateEnv({ NODE_ENV: 'development' });
    expect(devConfig.NODE_ENV).toBe('development');
    expect(devConfig.MONGODB_DB_NAME).toBe('sofe_dev');

    const testConfig = validateEnv({ NODE_ENV: 'test' });
    expect(testConfig.NODE_ENV).toBe('test');
  });

  it('passes in production when all required config and valid keys are provided', () => {
    const prodConfig = validateEnv(buildValidProdEnv());
    expect(prodConfig.NODE_ENV).toBe('production');
    expect(prodConfig.APP_ENV).toBe('prod');
    expect(validateCorsOrigins(prodConfig.CORS_ORIGINS)).toEqual([
      'https://app.sofe.example.com',
      'https://admin.sofe.example.com',
    ]);
  });

  it('does not require optional SENTRY_DSN or Cloudinary credentials when omitted in production', () => {
    expect(() => validateEnv(buildValidProdEnv())).not.toThrow();
  });

  it('rejects mock Cloudinary credentials if explicitly supplied in production', () => {
    expect(() =>
      validateEnv(
        buildValidProdEnv({
          CLOUDINARY_API_KEY: 'mock-cloudinary-key',
        }),
      ),
    ).toThrow(/CLOUDINARY_API_KEY/);
  });

  it('fails in production when required secrets and DB config are missing (no dev fallback)', () => {
    expect(() => validateEnv({ NODE_ENV: 'production', APP_ENV: 'prod' })).toThrow(
      /Production environment validation failed/,
    );
  });

  it('fails when NODE_ENV=production and APP_ENV=dev', () => {
    expect(() => validateEnv(buildValidProdEnv({ APP_ENV: 'dev' }))).toThrow(
      /APP_ENV cannot be "dev" when NODE_ENV is "production"/,
    );
  });

  it('rejects APP_ENV=prod when NODE_ENV is unset, development, or test', () => {
    expect(() => validateEnv(buildValidProdEnv({ NODE_ENV: undefined }))).toThrow(
      /NODE_ENV must be explicitly set to "production" when APP_ENV is "prod"/,
    );
    expect(() => validateEnv(buildValidProdEnv({ NODE_ENV: 'development' }))).toThrow(
      /NODE_ENV must be explicitly set to "production" when APP_ENV is "prod"/,
    );
    expect(() => validateEnv(buildValidProdEnv({ NODE_ENV: 'test' }))).toThrow(
      /NODE_ENV must be explicitly set to "production" when APP_ENV is "prod"/,
    );
  });

  it('rejects known hardcoded dev/localhost defaults in production', () => {
    expect(() =>
      validateEnv(
        buildValidProdEnv({
          MONGODB_URI: 'mongodb://127.0.0.1:27017/sofe_dev',
          MONGODB_DB_NAME: 'sofe_dev',
          FIELD_ENCRYPTION_KEY: 'MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=',
          ADMIN_JWT_SECRET: 'dev-admin-jwt-secret-key-32chars-min!',
          CORS_ORIGINS: 'http://localhost:3000',
        }),
      ),
    ).toThrow(/Production environment validation failed/);
  });

  it('rejects short encryption or JWT secrets and invalid PEM keys in production', () => {
    expect(() =>
      validateEnv(
        buildValidProdEnv({
          FIELD_ENCRYPTION_KEY: 'short-key',
          ADMIN_JWT_SECRET: 'short-jwt',
          FIREBASE_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----',
        }),
      ),
    ).toThrow(/FIELD_ENCRYPTION_KEY|ADMIN_JWT_SECRET|FIREBASE_PRIVATE_KEY/);
  });

  it('rejects missing Mux credentials in production when playback is enabled', () => {
    const configWithoutMux = buildValidProdEnv();
    delete configWithoutMux['MUX_TOKEN_ID'];
    delete configWithoutMux['MUX_SIGNING_PRIVATE_KEY'];
    delete configWithoutMux['MUX_WEBHOOK_SECRET'];

    expect(() => validateEnv(configWithoutMux)).toThrow(/MUX_TOKEN_ID/);
  });

  it('still requires MUX_WEBHOOK_SECRET in production when MUX_PLAYBACK_ENABLED=false unless MUX_WEBHOOK_ENABLED=false', () => {
    const configMissingWebhookSecret = buildValidProdEnv({ MUX_PLAYBACK_ENABLED: 'false' });
    delete configMissingWebhookSecret['MUX_TOKEN_ID'];
    delete configMissingWebhookSecret['MUX_TOKEN_SECRET'];
    delete configMissingWebhookSecret['MUX_SIGNING_KEY_ID'];
    delete configMissingWebhookSecret['MUX_SIGNING_PRIVATE_KEY'];
    delete configMissingWebhookSecret['MUX_WEBHOOK_SECRET'];

    expect(() => validateEnv(configMissingWebhookSecret)).toThrow(/MUX_WEBHOOK_SECRET/);

    const configMockWebhookSecret = buildValidProdEnv({
      MUX_PLAYBACK_ENABLED: 'false',
      MUX_WEBHOOK_SECRET: 'mock-mux-webhook-secret',
    });
    expect(() => validateEnv(configMockWebhookSecret)).toThrow(/MUX_WEBHOOK_SECRET/);

    // Passes when MUX_WEBHOOK_SECRET is configured even with playback disabled
    const configWithWebhookSecret = buildValidProdEnv({ MUX_PLAYBACK_ENABLED: 'false' });
    delete configWithWebhookSecret['MUX_TOKEN_ID'];
    delete configWithWebhookSecret['MUX_TOKEN_SECRET'];
    delete configWithWebhookSecret['MUX_SIGNING_KEY_ID'];
    delete configWithWebhookSecret['MUX_SIGNING_PRIVATE_KEY'];
    expect(() => validateEnv(configWithWebhookSecret)).not.toThrow();

    // Passes when both playback and webhooks are explicitly disabled
    const configBothDisabled = buildValidProdEnv({
      MUX_PLAYBACK_ENABLED: 'false',
      MUX_WEBHOOK_ENABLED: 'false',
    });
    delete configBothDisabled['MUX_TOKEN_ID'];
    delete configBothDisabled['MUX_TOKEN_SECRET'];
    delete configBothDisabled['MUX_SIGNING_KEY_ID'];
    delete configBothDisabled['MUX_SIGNING_PRIVATE_KEY'];
    delete configBothDisabled['MUX_WEBHOOK_SECRET'];
    expect(() => validateEnv(configBothDisabled)).not.toThrow();
  });

  it('requires HTTPS and rejects paths or trailing slashes in production API_BASE_URL and CORS_ORIGINS', () => {
    expect(() =>
      validateEnv(buildValidProdEnv({ API_BASE_URL: 'http://api.sofe.example.com' })),
    ).toThrow(/API_BASE_URL/);
    expect(() =>
      validateEnv(buildValidProdEnv({ API_BASE_URL: 'ftp://api.sofe.example.com' })),
    ).toThrow(/API_BASE_URL/);
    expect(() =>
      validateEnv(buildValidProdEnv({ CORS_ORIGINS: 'http://app.sofe.example.com' })),
    ).toThrow(/CORS_ORIGINS/);
    expect(() =>
      validateEnv(buildValidProdEnv({ CORS_ORIGINS: 'https://app.sofe.example.com/' })),
    ).toThrow(/CORS_ORIGINS/);
    expect(() =>
      validateEnv(buildValidProdEnv({ CORS_ORIGINS: 'https://app.sofe.example.com/app' })),
    ).toThrow(/CORS_ORIGINS/);
  });

  it('rejects blind trust proxy boolean and unbounded hop counts', () => {
    expect(() => validateEnv(buildValidProdEnv({ TRUST_PROXY_HOPS: 'true' }))).toThrow(
      /TRUST_PROXY_HOPS/,
    );
    expect(() => validateEnv(buildValidProdEnv({ TRUST_PROXY_HOPS: '10' }))).toThrow(
      /TRUST_PROXY_HOPS/,
    );
    expect(validateEnv(buildValidProdEnv({ TRUST_PROXY_HOPS: '1' })).TRUST_PROXY_HOPS).toBe(1);
  });

  it('rejects wildcard or malformed CORS origins in production', () => {
    expect(() => validateEnv(buildValidProdEnv({ CORS_ORIGINS: '*' }))).toThrow(/CORS_ORIGINS/);
    expect(() => validateEnv(buildValidProdEnv({ CORS_ORIGINS: 'not-a-url' }))).toThrow(
      /CORS_ORIGINS/,
    );
  });
});
