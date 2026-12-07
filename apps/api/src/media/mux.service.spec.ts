import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { MuxService } from './mux.service';
import * as crypto from 'crypto';

describe('MuxService', () => {
  let service: MuxService;

  const mockConfig: Record<string, string> = {
    MUX_TOKEN_ID: 'mock-mux-token-id',
    MUX_TOKEN_SECRET: 'mock-mux-token-secret',
    MUX_SIGNING_KEY_ID: 'signing-key-99',
    MUX_SIGNING_PRIVATE_KEY: 'mock-mux-private-key',
    MUX_WEBHOOK_SECRET: 'test-webhook-secret-xyz',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MuxService,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, defaultValue?: string) => mockConfig[key] ?? defaultValue,
          },
        },
      ],
    }).compile();

    service = module.get<MuxService>(MuxService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createDirectUploadUrl', () => {
    it('should generate direct upload URL and uploadId in development/test', async () => {
      const upload = await service.createDirectUploadUrl('https://admin.sofe.school');
      expect(upload.uploadUrl).toBeDefined();
      expect(upload.uploadId).toContain('mux-upload-');
    });
  });

  describe('verifyWebhookSignature', () => {
    const sampleBody = JSON.stringify({ id: 'evt-123', type: 'video.asset.ready' });

    it('should return true for a correctly signed webhook event', () => {
      const timestamp = Math.floor(Date.now() / 1000);
      const payloadToSign = `${timestamp}.${sampleBody}`;
      const signature = crypto
        .createHmac('sha256', 'test-webhook-secret-xyz')
        .update(payloadToSign)
        .digest('hex');

      const header = `t=${timestamp},v1=${signature}`;
      const isValid = service.verifyWebhookSignature(sampleBody, header);
      expect(isValid).toBe(true);
    });

    it('should return false when body has been tampered with', () => {
      const timestamp = Math.floor(Date.now() / 1000);
      const payloadToSign = `${timestamp}.${sampleBody}`;
      const signature = crypto
        .createHmac('sha256', 'test-webhook-secret-xyz')
        .update(payloadToSign)
        .digest('hex');

      const header = `t=${timestamp},v1=${signature}`;
      const tamperedBody = JSON.stringify({ id: 'evt-tampered', type: 'video.asset.ready' });
      const isValid = service.verifyWebhookSignature(tamperedBody, header);
      expect(isValid).toBe(false);
    });

    it('should reject webhook events with expired timestamp (> 300s)', () => {
      const expiredTimestamp = Math.floor(Date.now() / 1000) - 400; // 400s ago
      const payloadToSign = `${expiredTimestamp}.${sampleBody}`;
      const signature = crypto
        .createHmac('sha256', 'test-webhook-secret-xyz')
        .update(payloadToSign)
        .digest('hex');

      const header = `t=${expiredTimestamp},v1=${signature}`;
      const isValid = service.verifyWebhookSignature(sampleBody, header);
      expect(isValid).toBe(false);
    });

    it('should return false for malformed header', () => {
      expect(service.verifyWebhookSignature(sampleBody, '')).toBe(false);
      expect(service.verifyWebhookSignature(sampleBody, 'invalid-header')).toBe(false);
    });

    it('rejects malformed headers safely without throwing (missing timestamp, missing/malformed v1, non-numeric timestamp)', () => {
      const nowTs = Math.floor(Date.now() / 1000);
      const sig = crypto
        .createHmac('sha256', 'test-webhook-secret-xyz')
        .update(`${nowTs}.${sampleBody}`)
        .digest('hex');

      // Missing timestamp value
      expect(service.verifyWebhookSignature(sampleBody, `t=,v1=${sig}`)).toBe(false);
      expect(service.verifyWebhookSignature(sampleBody, `v1=${sig}`)).toBe(false);

      // Missing v1 value
      expect(service.verifyWebhookSignature(sampleBody, `t=${nowTs},v1`)).toBe(false);
      expect(service.verifyWebhookSignature(sampleBody, `t=${nowTs},v1=`)).toBe(false);

      // Multiple malformed v1 values
      expect(service.verifyWebhookSignature(sampleBody, `t=${nowTs},v1,v1=,v1=abc`)).toBe(false);

      // Non-numeric timestamp
      expect(service.verifyWebhookSignature(sampleBody, `t=abc,v1=${sig}`)).toBe(false);
      expect(service.verifyWebhookSignature(sampleBody, `t=${nowTs}xyz,v1=${sig}`)).toBe(false);
    });

    it('rejects mock or missing webhook secret in production and fails closed when webhooks are disabled', () => {
      expect(
        () =>
          new MuxService({
            get: (key: string, defaultValue?: string) => {
              if (key === 'NODE_ENV') return 'production';
              if (key === 'APP_ENV') return 'prod';
              if (key === 'MUX_WEBHOOK_SECRET') return 'mock-mux-webhook-secret';
              return mockConfig[key] ?? defaultValue;
            },
          } as unknown as ConfigService),
      ).toThrow(/MUX_WEBHOOK_SECRET/);

      const disabledWebhookService = new MuxService({
        get: (key: string, defaultValue?: string) => {
          if (key === 'NODE_ENV') return 'production';
          if (key === 'APP_ENV') return 'prod';
          if (key === 'MUX_WEBHOOK_ENABLED') return 'false';
          if (key === 'MUX_WEBHOOK_SECRET') return undefined;
          return mockConfig[key] ?? defaultValue;
        },
      } as unknown as ConfigService);

      const nowTs = Math.floor(Date.now() / 1000);
      const forgedWithDefault = crypto
        .createHmac('sha256', 'mock-mux-webhook-secret')
        .update(`${nowTs}.${sampleBody}`)
        .digest('hex');

      expect(
        disabledWebhookService.verifyWebhookSignature(
          sampleBody,
          `t=${nowTs},v1=${forgedWithDefault}`,
        ),
      ).toBe(false);
    });
  });

  describe('generatePlaybackToken', () => {
    it('should create valid 3-part JWT token with claims', () => {
      const token = service.generatePlaybackToken('playback-xyz-789');
      const parts = token.split('.');
      expect(parts.length).toBe(3);

      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));

      expect(header.kid).toBe('signing-key-99');
      expect(payload.sub).toBe('playback-xyz-789');
      expect(payload.aud).toBe('v');
      expect(payload.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
    });

    it('falls back safely to dev HMAC when MUX_SIGNING_PRIVATE_KEY is a placeholder PEM in non-production', () => {
      const devService = new MuxService({
        get: (key: string, defaultValue?: string) => {
          if (key === 'MUX_SIGNING_PRIVATE_KEY') {
            return '-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----';
          }
          if (key === 'NODE_ENV') return 'development';
          return mockConfig[key] ?? defaultValue;
        },
      } as unknown as ConfigService);

      const token = devService.generatePlaybackToken('pb-placeholder-1');
      expect(token.split('.').length).toBe(3);
    });

    it('signs verifiable RS256 JWT when valid RSA PEM (with escaped newlines) is configured', () => {
      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
      });
      const escapedPem = privateKey
        .export({ type: 'pkcs8', format: 'pem' })
        .toString()
        .replace(/\n/g, '\\n');

      const rsaService = new MuxService({
        get: (key: string, defaultValue?: string) => {
          if (key === 'MUX_SIGNING_PRIVATE_KEY') return escapedPem;
          return mockConfig[key] ?? defaultValue;
        },
      } as unknown as ConfigService);

      const token = rsaService.generatePlaybackToken('pb-real-rsa');
      const [headerB64, payloadB64, sigB64] = token.split('.');
      const verifier = crypto.createVerify('RSA-SHA256');
      verifier.update(`${headerB64}.${payloadB64}`);
      expect(verifier.verify(publicKey, sigB64, 'base64url')).toBe(true);
    });

    it('throws in production when configured PEM is unusable or mock instead of silently signing HMAC', () => {
      const prodService = new MuxService({
        get: (key: string, defaultValue?: string) => {
          if (key === 'MUX_SIGNING_PRIVATE_KEY') {
            return '-----BEGIN PRIVATE KEY-----\nnot-valid-base64\n-----END PRIVATE KEY-----';
          }
          if (key === 'MUX_WEBHOOK_SECRET') return 'whsec_prod_valid_secret_123456';
          if (key === 'NODE_ENV') return 'production';
          return mockConfig[key] ?? defaultValue;
        },
      } as unknown as ConfigService);

      expect(() => prodService.generatePlaybackToken('pb-prod-bad')).toThrow();

      const appEnvProdService = new MuxService({
        get: (key: string, defaultValue?: string) => {
          if (key === 'MUX_SIGNING_PRIVATE_KEY') return 'mock-mux-signing-private-key';
          if (key === 'MUX_WEBHOOK_SECRET') return 'whsec_prod_valid_secret_123456';
          if (key === 'NODE_ENV') return 'development';
          if (key === 'APP_ENV') return 'prod';
          return mockConfig[key] ?? defaultValue;
        },
      } as unknown as ConfigService);

      expect(() => appEnvProdService.generatePlaybackToken('pb-appenv-prod-mock')).toThrow();
    });
  });
});
