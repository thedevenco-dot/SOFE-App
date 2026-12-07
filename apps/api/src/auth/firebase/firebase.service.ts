import * as crypto from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { ERROR_CODES } from '@sofe/shared';
import { isProductionRuntime } from '../../config/runtime-env';

export interface DecodedLearnerToken {
  uid: string;
  email?: string;
  phone_number?: string;
  name?: string;
}

@Injectable()
export class FirebaseService {
  private readonly logger = new Logger(FirebaseService.name);
  private firebaseApp: admin.app.App | null = null;
  private initialized = false;
  private readonly isProduction: boolean;

  constructor(private readonly configService: ConfigService) {
    this.isProduction = isProductionRuntime(this.configService);

    const projectId = this.configService.get<string>(
      'FIREBASE_PROJECT_ID',
      this.isProduction ? '' : 'sofe-production',
    );
    const clientEmail = this.configService.get<string>('FIREBASE_CLIENT_EMAIL');
    const rawPrivateKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY');
    const normalizedPrivateKey = rawPrivateKey ? rawPrivateKey.replace(/\\n/g, '\n').trim() : '';

    const hasServiceAccountCert = Boolean(
      projectId &&
      clientEmail &&
      normalizedPrivateKey &&
      !normalizedPrivateKey.includes('...') &&
      normalizedPrivateKey.includes('-----BEGIN') &&
      normalizedPrivateKey.includes('PRIVATE KEY-----'),
    );

    if (this.isProduction) {
      if (!hasServiceAccountCert) {
        throw new Error(
          'Firebase Admin service account credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are required in production.',
        );
      }

      const appName = this.buildAppName('prod', projectId, clientEmail!, normalizedPrivateKey);
      this.firebaseApp = this.getOrInitApp(appName, {
        credential: admin.credential.cert({
          projectId,
          clientEmail: clientEmail!,
          privateKey: normalizedPrivateKey,
        }),
      });
      this.initialized = true;
      this.logger.log('Firebase Admin initialized with production service account certificate.');
      return;
    }

    // Non-production: full service account credential initialization if valid private key is present
    if (hasServiceAccountCert) {
      try {
        const appName = this.buildAppName('dev', projectId, clientEmail!, normalizedPrivateKey);
        this.firebaseApp = this.getOrInitApp(appName, {
          credential: admin.credential.cert({
            projectId,
            clientEmail: clientEmail!,
            privateKey: normalizedPrivateKey,
          }),
        });
        this.initialized = true;
        this.logger.log('Firebase Admin initialized with service account certificate.');
        return;
      } catch (err) {
        this.logger.warn(
          `Firebase Admin certificate initialization warning: ${(err as Error).message}`,
        );
      }
    }

    // Non-production project ID initialization
    if (projectId) {
      try {
        const appName = this.buildAppName('dev-project', projectId, '', '');
        this.firebaseApp = this.getOrInitApp(appName, { projectId });
        this.initialized = true;
        this.logger.log(`Firebase Admin initialized with project ID: ${projectId}`);
      } catch (err) {
        this.logger.warn(
          `Firebase Admin project initialization warning: ${(err as Error).message}`,
        );
      }
    } else {
      this.logger.warn(
        'Firebase Admin credentials not fully configured; development/test mode active.',
      );
    }
  }

  private buildAppName(
    scope: string,
    projectId: string,
    clientEmail: string,
    privateKey: string,
  ): string {
    const fingerprint = crypto
      .createHash('sha256')
      .update(`${scope}:${projectId}:${clientEmail}:${privateKey}`)
      .digest('hex')
      .slice(0, 12);
    return `sofe-${scope}-${fingerprint}`;
  }

  private getOrInitApp(name: string, options: admin.AppOptions): admin.app.App {
    const existing = admin.apps.find((app) => app?.name === name);
    if (existing) {
      return existing;
    }
    return admin.initializeApp(options, name);
  }

  async verifyIdToken(token: string): Promise<DecodedLearnerToken> {
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHENTICATED,
        message: 'Invalid or missing authentication token',
      });
    }

    // Mock/test tokens are strictly restricted to non-production environments
    if (
      !this.isProduction &&
      (token.startsWith('mock-token-') || token.startsWith('test-token-'))
    ) {
      const parts = token.split('-');
      const uid = parts.slice(2).join('-') || 'test-learner-123';
      return {
        uid,
        email: `${uid}@example.com`,
        name: 'Test Founder',
      };
    }

    // Cryptographic verification via Firebase Admin SDK
    if (this.initialized && this.firebaseApp) {
      try {
        const decoded = await this.firebaseApp.auth().verifyIdToken(token);
        return {
          uid: decoded.uid,
          email: decoded.email,
          phone_number: decoded.phone_number,
          name: decoded.name,
        };
      } catch (verifyErr) {
        this.logger.warn(`Firebase token verification failed: ${(verifyErr as Error).message}`);
      }
    }

    // Unsigned JWT payload decoding is strictly restricted to non-production environments
    if (!this.isProduction) {
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
          const payload = JSON.parse(payloadJson);
          const uid = payload.user_id || payload.sub || payload.uid;
          if (uid) {
            this.logger.log(`Development mode: accepted client token for user: ${uid}`);
            return {
              uid,
              email: payload.email,
              phone_number: payload.phone_number,
              name: payload.name || 'Aspiring Founder',
            };
          }
        }
      } catch (decodeErr) {
        this.logger.warn(`JWT payload decoding failed: ${(decodeErr as Error).message}`);
      }
    }

    throw new UnauthorizedException({
      code: ERROR_CODES.UNAUTHENTICATED,
      message: 'Firebase token verification failed or expired',
    });
  }
}
