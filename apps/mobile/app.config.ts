import { ExpoConfig, ConfigContext } from 'expo/config';
import fs from 'fs';
import path from 'path';

/**
 * Resolves the Google Services configuration file for Android builds:
 * 1. Checks GOOGLE_SERVICES_JSON environment variable (used by EAS file-type secrets).
 *    Ensures raw JSON content strings are not mistakenly treated as file paths.
 * 2. Checks local ./google-services.json in the mobile app root.
 * 3. Returns undefined if no valid file is present.
 */
function resolveGoogleServicesFile(): string | undefined {
  const envVal = process.env.GOOGLE_SERVICES_JSON;
  if (envVal) {
    const trimmed = envVal.trim();
    // Do not assume a JSON environment variable containing file contents is itself a valid file path
    if (!trimmed.startsWith('{')) {
      if (fs.existsSync(trimmed)) {
        return trimmed;
      }
      const resolved = path.resolve(__dirname, trimmed);
      if (fs.existsSync(resolved)) {
        return resolved;
      }
      return trimmed;
    }
  }

  // Local development fallback
  const localFile = path.resolve(__dirname, 'google-services.json');
  if (fs.existsSync(localFile)) {
    return './google-services.json';
  }

  return undefined;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleServicesFile = resolveGoogleServicesFile();

  return {
    ...config,
    name: config.name ?? 'SOFE',
    slug: config.slug ?? 'sofe',
    android: {
      ...config.android,
      package: config.android?.package ?? 'com.sofe.app',
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
