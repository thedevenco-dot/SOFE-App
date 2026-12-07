import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { spawn, type ChildProcess } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as net from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import * as admin from 'firebase-admin';
import { Connection } from 'mongoose';
import request from 'supertest';

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close(() => reject(new Error('Unable to allocate port')));
        return;
      }
      const port = addr.port;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

function findMongodExecutable(): string {
  const candidates = [
    process.env['MONGOD_PATH'],
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'mongod',
  ].filter((v): v is string => Boolean(v));
  for (const candidate of candidates) {
    if (candidate === 'mongod' || fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return 'mongod';
}

async function waitForPortOpen(host: string, port: number, timeoutMs = 35000): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const open = await new Promise<boolean>((resolve) => {
      const sock = net.createConnection({ host, port });
      sock.once('connect', () => {
        sock.end();
        resolve(true);
      });
      sock.once('error', () => {
        sock.destroy();
        resolve(false);
      });
    });
    if (open) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for mongod on ${host}:${port}`);
}

function signMuxPayload(rawBody: string, secret: string): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

describe('Phase 4.2A API Security & Production Configuration Hardening (Real AppModule + MongoDB)', () => {
  jest.setTimeout(60000);

  let mongodProc: ChildProcess | null = null;
  let dbDir = '';
  let app: INestApplication | null = null;
  let connection: Connection | null = null;
  let originalEnv: NodeJS.ProcessEnv;

  const muxWebhookSecret = crypto.randomBytes(24).toString('hex');
  const dbName = 'sofe_phase42a_security';

  beforeAll(async () => {
    originalEnv = { ...process.env };

    const mongoPort = await getFreePort();
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sofe-phase42a-mongo-'));

    mongodProc = spawn(
      findMongodExecutable(),
      ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'],
      { stdio: ['ignore', 'ignore', 'ignore'] },
    );

    await waitForPortOpen('127.0.0.1', mongoPort);

    const { privateKey: rsaPem } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    process.env['NODE_ENV'] = 'production';
    process.env['APP_ENV'] = 'prod';
    process.env['PORT'] = '4000';
    process.env['TRUST_PROXY_HOPS'] = '1';
    process.env['API_BASE_URL'] = 'https://api.sofe.example.com';
    process.env['CORS_ORIGINS'] = ' https://app.sofe.example.com , https://admin.sofe.example.com ';
    process.env['TZ'] = 'UTC';
    process.env['SENTRY_DSN'] = '';
    process.env['CLOUDINARY_CLOUD_NAME'] = '';
    process.env['CLOUDINARY_API_KEY'] = '';
    process.env['CLOUDINARY_API_SECRET'] = '';
    process.env['MONGODB_URI'] = `mongodb://127.0.0.1:${mongoPort}/${dbName}`;
    process.env['MONGODB_DB_NAME'] = dbName;
    process.env['FIELD_ENCRYPTION_KEY'] = crypto.randomBytes(32).toString('base64');
    process.env['ADMIN_JWT_SECRET'] = crypto.randomBytes(32).toString('hex');
    process.env['FIREBASE_PROJECT_ID'] = 'sofe-sec-test-project';
    process.env['FIREBASE_CLIENT_EMAIL'] =
      'firebase-adminsdk@sofe-sec-test-project.iam.gserviceaccount.com';
    process.env['FIREBASE_PRIVATE_KEY'] = rsaPem.replace(/\n/g, '\\n');
    process.env['MUX_PLAYBACK_ENABLED'] = 'true';
    process.env['MUX_TOKEN_ID'] = 'prod-mux-token-id-sec';
    process.env['MUX_TOKEN_SECRET'] = 'prod-mux-token-secret-sec';
    process.env['MUX_SIGNING_KEY_ID'] = 'prod-mux-signing-key-sec';
    process.env['MUX_SIGNING_PRIVATE_KEY'] = rsaPem;
    process.env['MUX_WEBHOOK_SECRET'] = muxWebhookSecret;

    const { AppModule } = await import('../../app.module');
    const { configureApp } = await import('../../app.setup');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    configureApp(app);
    await app.init();

    connection = moduleRef.get<Connection>(getConnectionToken());
    if (connection.db?.databaseName !== dbName) {
      throw new Error(`Unsafe DB target: ${connection.db?.databaseName}`);
    }
  });

  afterAll(async () => {
    try {
      if (connection && connection.readyState === 1) {
        await connection.dropDatabase();
        await connection.close();
      }
      if (app) {
        await app.close();
      }
      await Promise.all(
        admin.apps.filter((a): a is admin.app.App => Boolean(a)).map((a) => a.delete()),
      );
    } finally {
      process.env = originalEnv;
      if (mongodProc) {
        const proc = mongodProc;
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 3000);
          proc.once('exit', () => {
            clearTimeout(timer);
            resolve();
          });
          proc.kill('SIGTERM');
        });
      }
      if (dbDir && fs.existsSync(dbDir)) {
        fs.rmSync(dbDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      }
    }
  });

  it('rejects mock-token-*, test-token-*, and unsigned JWTs in production runtime', async () => {
    const server = app!.getHttpServer();

    await request(server)
      .post('/api/v1/auth/session')
      .set('Authorization', 'Bearer mock-token-attacker')
      .expect(401);

    await request(server)
      .post('/api/v1/auth/session')
      .set('Authorization', 'Bearer test-token-attacker')
      .expect(401);

    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ user_id: 'attacker' })).toString('base64url');
    const unsignedJwt = `${header}.${payload}.unsigned`;

    await request(server)
      .post('/api/v1/auth/session')
      .set('Authorization', `Bearer ${unsignedJwt}`)
      .expect(401);

    await request(server)
      .get('/api/v1/me')
      .set('Authorization', 'Bearer test-token-attacker')
      .expect(401);
  });

  it('disables Swagger UI and OpenAPI JSON in production', async () => {
    const server = app!.getHttpServer();

    await request(server).get('/api/docs').expect(404);
    await request(server).get('/api/docs-json').expect(404);
  });

  it('applies Helmet security headers and trimmed CORS origins', async () => {
    const server = app!.getHttpServer();

    const allowedRes = await request(server)
      .get('/api/v1/health')
      .set('Origin', 'https://admin.sofe.example.com')
      .expect(200);

    expect(allowedRes.headers['x-content-type-options']).toBe('nosniff');
    expect(allowedRes.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(allowedRes.headers['strict-transport-security']).toBeDefined();
    expect(allowedRes.headers['x-powered-by']).toBeUndefined();
    expect(allowedRes.headers['access-control-allow-origin']).toBe(
      'https://admin.sofe.example.com',
    );

    const disallowedRes = await request(server)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com')
      .expect(200);

    expect(disallowedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('verifies Mux webhooks strictly against exact unparsed raw request bytes', async () => {
    const server = app!.getHttpServer();

    // Intentionally pretty-printed & non-canonical key ordering so JSON.stringify() would differ
    const rawPayload =
      '{\n  "type": "video.asset.ready",\n  "id": "evt-sec-raw-1",\n  "data": { "id": "asset-sec-1", "playback_ids": [{ "id": "pb-sec-1" }], "duration": 95 }\n}';
    const validSig = signMuxPayload(rawPayload, muxWebhookSecret);

    const okRes = await request(server)
      .post('/api/v1/webhooks/mux')
      .set('Content-Type', 'application/json')
      .set('mux-signature', validSig)
      .send(rawPayload)
      .expect(200);

    expect(okRes.body).toMatchObject({ received: true });

    // Re-serialized compact JSON with the previous signature must fail cryptographic verification
    const compactPayload = JSON.stringify(JSON.parse(rawPayload));
    expect(compactPayload).not.toBe(rawPayload);

    await request(server)
      .post('/api/v1/webhooks/mux')
      .set('Content-Type', 'application/json')
      .set('mux-signature', validSig)
      .send(compactPayload)
      .expect(401);

    await request(server)
      .post('/api/v1/webhooks/mux')
      .set('Content-Type', 'application/json')
      .set('mux-signature', 't=12345,v1=tampered')
      .send(rawPayload)
      .expect(401);

    // Concurrent identical Mux webhook deliveries must deduplicate cleanly without 500 or duplicate docs
    const concurrentRawPayload =
      '{\n  "type": "video.asset.ready",\n  "id": "evt-sec-concurrent-1",\n  "data": { "id": "asset-sec-concurrent", "playback_ids": [{ "id": "pb-sec-conc" }], "duration": 120 }\n}';
    const concurrentSig = signMuxPayload(concurrentRawPayload, muxWebhookSecret);

    const [concA, concB] = await Promise.all([
      request(server)
        .post('/api/v1/webhooks/mux')
        .set('Content-Type', 'application/json')
        .set('mux-signature', concurrentSig)
        .send(concurrentRawPayload),
      request(server)
        .post('/api/v1/webhooks/mux')
        .set('Content-Type', 'application/json')
        .set('mux-signature', concurrentSig)
        .send(concurrentRawPayload),
    ]);
    expect([concA.status, concB.status]).toEqual([200, 200]);
    const savedEvents = await connection!
      .db!.collection('webhookEvents')
      .countDocuments({ provider: 'mux', eventId: 'evt-sec-concurrent-1' });
    expect(savedEvents).toBe(1);
  });

  it('applies targeted rate limiting on auth and quiz submission endpoints without throttling catalog or playback', async () => {
    const server = app!.getHttpServer();

    // Public catalog should remain unthrottled across many requests
    for (let i = 0; i < 15; i += 1) {
      await request(server).get('/api/v1/courses').expect(200);
    }

    // Lesson playback-token should remain unthrottled across >15 calls (returns 401 unauthenticated, not 429)
    for (let i = 0; i < 16; i += 1) {
      await request(server)
        .post('/api/v1/lessons/507f1f77bcf86cd799439011/playback-token')
        .expect(401);
    }

    // Behind 1 trusted proxy hop (TRUST_PROXY_HOPS=1):
    // Client A (198.51.100.10) exhausts /auth/session (limit 10), even if spoofing left-side XFF hops.
    // Client B (198.51.100.11) behind the same proxy retains an independent rate-limit bucket.
    const clientASessionCount = 10;
    for (let i = 0; i < clientASessionCount; i += 1) {
      await request(server)
        .post('/api/v1/auth/session')
        .set('X-Forwarded-For', '198.51.100.10')
        .send({})
        .expect(401);
    }

    // Client A attempting to spoof an arbitrary left-hand X-Forwarded-For IP cannot bypass limit
    const spoofedBypassAttempt = await request(server)
      .post('/api/v1/auth/session')
      .set('X-Forwarded-For', '203.0.113.77, 198.51.100.10')
      .send({})
      .expect(429);
    expect(spoofedBypassAttempt.body.error.code).toBe('RATE_LIMITED');

    // Distinct Client B behind same trusted proxy still reaches controller (401, not 429)
    await request(server)
      .post('/api/v1/auth/session')
      .set('X-Forwarded-For', '198.51.100.11')
      .send({})
      .expect(401);

    // Quiz submission enforces IP DoS protection (ipLimit: 60 / 60s; user-scoped limit tested in unit spec)
    let quizThrottled = false;
    for (let i = 0; i < 65; i += 1) {
      const res = await request(server)
        .post('/api/v1/lessons/507f1f77bcf86cd799439011/quiz/submit')
        .set('X-Forwarded-For', '198.51.100.20')
        .send({ answers: {} });
      if (res.status === 429) {
        quizThrottled = true;
        expect(res.body.error.code).toBe('RATE_LIMITED');
        break;
      }
      expect(res.status).toBe(401);
    }
    expect(quizThrottled).toBe(true);
  });

  it('reports database readiness on /health/ready and returns 503 without leaking secrets when DB is disconnected', async () => {
    const server = app!.getHttpServer();

    const readyRes = await request(server).get('/api/v1/health/ready').expect(200);
    expect(readyRes.body.data).toMatchObject({
      status: 'ok',
      database: 'up',
    });

    // Drop DB before disconnecting so cleanup has nothing left, then close Mongoose connection
    await connection!.dropDatabase();
    await connection!.close();

    const unreadyRes = await request(server).get('/api/v1/health/ready').expect(503);
    const serialized = JSON.stringify(unreadyRes.body);
    expect(serialized).not.toContain('mongodb://');
    expect(serialized).not.toContain('127.0.0.1');
    expect(serialized).not.toContain(dbName);

    // Liveness endpoint still responds fast
    await request(server).get('/api/v1/health').expect(200);
  });
});
