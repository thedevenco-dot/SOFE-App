import * as Sentry from '@sentry/node';

let sentryInitialized = false;

export function initSentry(dsn?: string, environment?: string): void {
  if (!dsn || sentryInitialized) {
    return;
  }

  Sentry.init({
    dsn,
    environment: environment || process.env['APP_ENV'] || process.env['NODE_ENV'] || 'dev',
    tracesSampleRate: 1.0,
  });
  sentryInitialized = true;
}
