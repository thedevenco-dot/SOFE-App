import type { ConfigService } from '@nestjs/config';

export interface RuntimeEnvSource {
  NODE_ENV?: unknown;
  APP_ENV?: unknown;
}

const KNOWN_DEV_OR_MOCK_SECRETS = new Set([
  'mongodb://127.0.0.1:27017/sofe_dev',
  'sofe_dev',
  'MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=',
  'dev-admin-jwt-secret-key-32chars-min!',
  'sofe-dev',
  'mock-cloudinary-key',
  'mock-cloudinary-secret',
  'mock-mux-token-id',
  'mock-mux-token-secret',
  'mock-mux-signing-key-id',
  'mock-mux-signing-private-key',
  'mock-mux-webhook-secret',
]);

/**
 * Single source of truth for detecting production runtime across config validation,
 * auth services/guards, media signing, database setup, crypto, and HTTP bootstrap.
 */
export function isProductionRuntime(source?: ConfigService | RuntimeEnvSource): boolean {
  let nodeEnv: unknown;
  let appEnv: unknown;

  if (source && typeof (source as ConfigService).get === 'function') {
    const configService = source as ConfigService;
    nodeEnv = configService.get<string>('NODE_ENV') ?? process.env['NODE_ENV'];
    appEnv = configService.get<string>('APP_ENV') ?? process.env['APP_ENV'];
  } else if (source) {
    nodeEnv = (source as RuntimeEnvSource).NODE_ENV;
    appEnv = (source as RuntimeEnvSource).APP_ENV;
  } else {
    nodeEnv = process.env['NODE_ENV'];
    appEnv = process.env['APP_ENV'];
  }

  return nodeEnv === 'production' || appEnv === 'prod';
}

export function isPlaceholderOrDevSecret(value: string): boolean {
  const normalized = value.trim();
  const lower = normalized.toLowerCase();
  return (
    KNOWN_DEV_OR_MOCK_SECRETS.has(normalized) ||
    lower.startsWith('mock-') ||
    lower.startsWith('dev-') ||
    lower.startsWith('test-') ||
    lower.includes('placeholder') ||
    lower.includes('changeme') ||
    normalized.includes('...')
  );
}
