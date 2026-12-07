import * as crypto from 'node:crypto';
import { z } from 'zod';
import { isPlaceholderOrDevSecret, isProductionRuntime } from './runtime-env';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_ENV: z.enum(['dev', 'staging', 'prod']).default('dev'),
  PORT: z.coerce.number().int().positive().default(4000),
  /**
   * Bounded reverse-proxy hop count for Express `trust proxy` (0 disables X-Forwarded-For trust;
   * set e.g. 1 when running directly behind a single managed proxy such as Render).
   * Wildcard `true` is deliberately unsupported.
   */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  API_BASE_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  TZ: z.string().default('UTC'),
  SENTRY_DSN: z.string().url().optional().or(z.literal('')),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/sofe_dev'),
  MONGODB_DB_NAME: z.string().default('sofe_dev'),
  FIELD_ENCRYPTION_KEY: z.string().default('MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE='),
  ADMIN_JWT_SECRET: z.string().default('dev-admin-jwt-secret-key-32chars-min!'),

  // Firebase Admin
  FIREBASE_PROJECT_ID: z.string().default('sofe-production'),
  FIREBASE_CLIENT_EMAIL: z.string().optional().or(z.literal('')),
  FIREBASE_PRIVATE_KEY: z.string().optional().or(z.literal('')),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().default('sofe-dev'),
  CLOUDINARY_API_KEY: z.string().default('mock-cloudinary-key'),
  CLOUDINARY_API_SECRET: z.string().default('mock-cloudinary-secret'),

  // Mux
  MUX_PLAYBACK_ENABLED: z.enum(['true', 'false']).default('true'),
  MUX_WEBHOOK_ENABLED: z.enum(['true', 'false']).default('true'),
  MUX_TOKEN_ID: z.string().default('mock-mux-token-id'),
  MUX_TOKEN_SECRET: z.string().default('mock-mux-token-secret'),
  MUX_SIGNING_KEY_ID: z.string().default('mock-mux-signing-key-id'),
  MUX_SIGNING_PRIVATE_KEY: z.string().default('mock-mux-signing-private-key'),
  MUX_WEBHOOK_SECRET: z.string().default('mock-mux-webhook-secret'),
});

export type EnvConfig = z.infer<typeof envSchema>;

function isLocalhostUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
}

function normalizePemInput(rawValue: string): string {
  const withNewlines = rawValue.replace(/\\n/g, '\n').trim();
  if (withNewlines.includes('-----BEGIN')) {
    return withNewlines;
  }
  return Buffer.from(rawValue.trim(), 'base64').toString('utf8').replace(/\\n/g, '\n').trim();
}

function isValidPrivateKey(rawValue: string, allowBase64Pem: boolean): boolean {
  if (!rawValue || rawValue.includes('...') || isPlaceholderOrDevSecret(rawValue)) {
    return false;
  }
  try {
    const pem = allowBase64Pem
      ? normalizePemInput(rawValue)
      : rawValue.replace(/\\n/g, '\n').trim();
    if (!pem.includes('-----BEGIN') || !pem.includes('PRIVATE KEY-----')) {
      return false;
    }
    crypto.createPrivateKey(pem);
    return true;
  } catch {
    return false;
  }
}

export function validateCorsOrigins(rawCorsOrigins: string): string[] {
  const origins = rawCorsOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins;
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const formatted = JSON.stringify(result.error.format(), null, 2);
    throw new Error(`Environment validation failed:\n${formatted}`);
  }

  const rawNodeEnv = typeof config['NODE_ENV'] === 'string' ? config['NODE_ENV'] : undefined;
  const nodeEnv = rawNodeEnv ?? result.data.NODE_ENV;
  const appEnv = typeof config['APP_ENV'] === 'string' ? config['APP_ENV'] : result.data.APP_ENV;

  if (nodeEnv === 'production' && appEnv === 'dev') {
    throw new Error(
      'Environment validation failed:\n- APP_ENV cannot be "dev" when NODE_ENV is "production".',
    );
  }

  if (appEnv === 'prod' && rawNodeEnv !== 'production') {
    throw new Error(
      'Environment validation failed:\n- NODE_ENV must be explicitly set to "production" when APP_ENV is "prod".',
    );
  }

  const isProd = isProductionRuntime({ NODE_ENV: nodeEnv, APP_ENV: appEnv });
  if (!isProd) {
    return result.data;
  }

  const issues: string[] = [];
  const getRaw = (key: string): string | undefined => {
    const raw = config[key];
    return typeof raw === 'string' ? raw.trim() : undefined;
  };

  const requireSecret = (key: string, minLength = 1): string | undefined => {
    const val = getRaw(key);
    if (!val) {
      issues.push(`${key} is required in production.`);
      return undefined;
    }
    if (isPlaceholderOrDevSecret(val)) {
      issues.push(`${key} must not use a dev/mock/placeholder value in production.`);
      return undefined;
    }
    if (val.length < minLength) {
      issues.push(`${key} must be at least ${minLength} characters in production.`);
      return undefined;
    }
    return val;
  };

  const mongoUri = requireSecret('MONGODB_URI');
  if (mongoUri) {
    if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
      issues.push('MONGODB_URI must start with mongodb:// or mongodb+srv:// in production.');
    }
    if (/(^|\/)sofe_dev(\?|$)/i.test(mongoUri)) {
      issues.push('MONGODB_URI must not point to the development database in production.');
    }
  }

  requireSecret('MONGODB_DB_NAME');
  requireSecret('FIELD_ENCRYPTION_KEY', 32);
  requireSecret('ADMIN_JWT_SECRET', 32);

  const apiBaseUrl = getRaw('API_BASE_URL');
  if (!apiBaseUrl || isLocalhostUrl(apiBaseUrl)) {
    issues.push(
      'API_BASE_URL must be explicitly configured as a non-localhost HTTPS URL in production.',
    );
  } else {
    try {
      const parsedApiBase = new URL(apiBaseUrl);
      if (parsedApiBase.protocol !== 'https:') {
        issues.push('API_BASE_URL must use https:// in production.');
      }
    } catch {
      issues.push('API_BASE_URL must be a valid HTTPS URL in production.');
    }
  }

  const rawCors = getRaw('CORS_ORIGINS');
  if (!rawCors) {
    issues.push('CORS_ORIGINS is required in production.');
  } else {
    const origins = validateCorsOrigins(rawCors);
    if (origins.length === 0) {
      issues.push('CORS_ORIGINS must include at least one valid HTTPS origin in production.');
    }
    for (const origin of origins) {
      if (origin === '*') {
        issues.push('CORS_ORIGINS must not use wildcard "*" in production.');
        continue;
      }
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'https:') {
          issues.push('CORS_ORIGINS entries must use https:// in production.');
        }
        if (isLocalhostUrl(origin)) {
          issues.push('CORS_ORIGINS must not target localhost or 127.0.0.1 in production.');
        }
        if (
          origin.endsWith('/') ||
          parsed.pathname !== '/' ||
          Boolean(parsed.search) ||
          Boolean(parsed.hash)
        ) {
          issues.push(
            'CORS_ORIGINS entries must not include paths, trailing slashes, queries, or fragments.',
          );
        }
      } catch {
        issues.push('CORS_ORIGINS contains an invalid origin URL.');
      }
    }
  }

  const fbProjectId = getRaw('FIREBASE_PROJECT_ID');
  if (
    !fbProjectId ||
    fbProjectId.toLowerCase().startsWith('mock-') ||
    fbProjectId.includes('...')
  ) {
    issues.push('FIREBASE_PROJECT_ID is required in production.');
  }

  const fbClientEmail = getRaw('FIREBASE_CLIENT_EMAIL');
  if (
    !fbClientEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fbClientEmail) ||
    isPlaceholderOrDevSecret(fbClientEmail)
  ) {
    issues.push('FIREBASE_CLIENT_EMAIL must be a valid service account email in production.');
  }

  const fbPrivateKey = getRaw('FIREBASE_PRIVATE_KEY');
  if (!fbPrivateKey || !isValidPrivateKey(fbPrivateKey, false)) {
    issues.push('FIREBASE_PRIVATE_KEY must be a valid PEM private key in production.');
  }

  const muxPlaybackEnabled = getRaw('MUX_PLAYBACK_ENABLED') !== 'false';
  if (muxPlaybackEnabled) {
    requireSecret('MUX_TOKEN_ID');
    requireSecret('MUX_TOKEN_SECRET');
    requireSecret('MUX_SIGNING_KEY_ID');

    const muxPrivateKey = getRaw('MUX_SIGNING_PRIVATE_KEY');
    if (!muxPrivateKey || !isValidPrivateKey(muxPrivateKey, true)) {
      issues.push(
        'MUX_SIGNING_PRIVATE_KEY must be a valid RSA/PKCS8 private key when MUX_PLAYBACK_ENABLED is true in production.',
      );
    }
  }

  // Webhook secret is required independently of video playback unless webhooks are explicitly disabled
  const muxWebhookEnabled = getRaw('MUX_WEBHOOK_ENABLED') !== 'false';
  if (muxWebhookEnabled) {
    requireSecret('MUX_WEBHOOK_SECRET', 16);
  } else {
    const rawWebhookSecret = getRaw('MUX_WEBHOOK_SECRET');
    if (rawWebhookSecret && isPlaceholderOrDevSecret(rawWebhookSecret)) {
      issues.push('MUX_WEBHOOK_SECRET must not use a mock/dev placeholder value in production.');
    }
  }

  for (const cloudinaryKey of [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ] as const) {
    const val = getRaw(cloudinaryKey);
    if (val && isPlaceholderOrDevSecret(val)) {
      issues.push(`${cloudinaryKey} must not use a mock/dev placeholder value in production.`);
    }
  }

  if (issues.length > 0) {
    throw new Error(`Production environment validation failed:\n- ${issues.join('\n- ')}`);
  }

  return result.data;
}
