import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'node:fs';
import * as net from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import mongoose, { Types } from 'mongoose';
import { DATABASE_INDEX_DEFINITIONS, createAllIndexes } from './create-indexes';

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

describe('Database Index Creation Integration (Real MongoDB)', () => {
  jest.setTimeout(60000);

  let mongodProc: ChildProcess | null = null;
  let dbDir = '';
  let mongoPort = 0;

  beforeAll(async () => {
    mongoPort = await getFreePort();
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sofe-phase42b-indexes-'));

    mongodProc = spawn(
      findMongodExecutable(),
      ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'],
      { stdio: ['ignore', 'ignore', 'ignore'] },
    );

    await waitForPortOpen('127.0.0.1', mongoPort);
  });

  afterAll(async () => {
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
  });

  it('creates all declared & unique indexes idempotently without dropping existing data or custom indexes', async () => {
    const dbName = 'sofe_index_verify';
    const uri = `mongodb://127.0.0.1:${mongoPort}/${dbName}`;

    // 1. Seed initial sample documents + a pre-existing custom index before running createAllIndexes
    const conn = await mongoose.createConnection(uri, { dbName }).asPromise();
    try {
      await conn.collection('pointsLedger').insertOne({
        userId: new Types.ObjectId(),
        amount: 50,
        balanceAfter: 50,
        reason: 'quiz',
        idempotencyKey: 'seed-unique-ledger-1',
        createdAt: new Date(),
      });
      await conn.collection('notifications').createIndex({ customPreserveMe: 1 });
    } finally {
      await conn.close();
    }

    // 2. First execution of createAllIndexes
    const firstSummary = await createAllIndexes({ uri, dbName, silent: true });
    expect(firstSummary.length).toBe(DATABASE_INDEX_DEFINITIONS.length);

    // 3. Re-run createAllIndexes repeatedly to verify idempotency
    const secondSummary = await createAllIndexes({ uri, dbName, silent: true });
    expect(secondSummary.length).toBe(DATABASE_INDEX_DEFINITIONS.length);

    // 4. Verify live MongoDB indexes, unique enforcement, preserved documents, and preserved custom index
    const verifyConn = await mongoose.createConnection(uri, { dbName }).asPromise();
    try {
      const summaryByCol = new Map(secondSummary.map((s) => [s.collectionName, s.indexes]));

      // PointsLedger unique idempotencyKey + userId/createdAt
      const ledgerIndexes = summaryByCol.get('pointsLedger')!;
      expect(
        ledgerIndexes.some((idx) => idx.key['idempotencyKey'] === 1 && idx.unique === true),
      ).toBe(true);
      expect(
        ledgerIndexes.some((idx) => idx.key['userId'] === 1 && idx.key['createdAt'] === -1),
      ).toBe(true);

      // Existing document preserved
      expect(await verifyConn.collection('pointsLedger').countDocuments()).toBe(1);

      // Duplicate insert rejects via unique index
      await expect(
        verifyConn.collection('pointsLedger').insertOne({
          userId: new Types.ObjectId(),
          amount: 50,
          balanceAfter: 100,
          reason: 'quiz',
          idempotencyKey: 'seed-unique-ledger-1',
          createdAt: new Date(),
        }),
      ).rejects.toThrow(/E11000/);

      // WebhookEvents unique compound index { provider: 1, eventId: 1 }
      const webhookIndexes = summaryByCol.get('webhookEvents')!;
      expect(
        webhookIndexes.some(
          (idx) => idx.key['provider'] === 1 && idx.key['eventId'] === 1 && idx.unique === true,
        ),
      ).toBe(true);

      // LessonProgress compound indexes
      const lpIndexes = summaryByCol.get('lessonProgress')!;
      expect(
        lpIndexes.some(
          (idx) => idx.key['userId'] === 1 && idx.key['lessonId'] === 1 && idx.unique === true,
        ),
      ).toBe(true);
      expect(
        lpIndexes.some(
          (idx) => idx.key['userId'] === 1 && idx.key['courseId'] === 1 && idx.key['status'] === 1,
        ),
      ).toBe(true);

      // PracticeAttempts & Notifications
      const paIndexes = summaryByCol.get('practiceAttempts')!;
      expect(
        paIndexes.some(
          (idx) => idx.key['userId'] === 1 && idx.key['passed'] === 1 && idx.key['quizId'] === 1,
        ),
      ).toBe(true);

      const notifIndexes = summaryByCol.get('notifications')!;
      expect(notifIndexes.some((idx) => idx.key['customPreserveMe'] === 1)).toBe(true);
      expect(
        notifIndexes.some(
          (idx) =>
            idx.key['userId'] === 1 && idx.key['readAt'] === 1 && idx.key['createdAt'] === -1,
        ),
      ).toBe(true);
    } finally {
      await verifyConn.dropDatabase();
      await verifyConn.close();
    }
  });

  it('surfaces duplicate-key index creation errors loudly without swallowing them or exposing credentials', async () => {
    const dbName = 'sofe_index_dup_fail';
    const uri = `mongodb://127.0.0.1:${mongoPort}/${dbName}`;

    const conn = await mongoose.createConnection(uri, { dbName }).asPromise();
    try {
      await conn.collection('pointsLedger').insertMany([
        {
          userId: new Types.ObjectId(),
          amount: 10,
          balanceAfter: 10,
          reason: 'quiz',
          idempotencyKey: 'dup-key-collision',
          createdAt: new Date(),
        },
        {
          userId: new Types.ObjectId(),
          amount: 10,
          balanceAfter: 20,
          reason: 'quiz',
          idempotencyKey: 'dup-key-collision',
          createdAt: new Date(),
        },
      ]);
    } finally {
      await conn.close();
    }

    try {
      await createAllIndexes({ uri, dbName, silent: true });
      fail('Expected createAllIndexes to fail on duplicate idempotencyKey documents');
    } catch (err) {
      const msg = (err as Error).message;
      expect(msg).toContain('Failed to create indexes for collection "pointsLedger"');
      expect(msg).not.toContain(uri);
    } finally {
      const cleanup = await mongoose.createConnection(uri, { dbName }).asPromise();
      await cleanup.dropDatabase();
      await cleanup.close();
    }
  });
});
