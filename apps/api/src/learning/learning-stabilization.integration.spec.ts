import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { spawn, type ChildProcess } from 'child_process';
import * as fs from 'fs';
import { Connection, Types } from 'mongoose';
import * as net from 'net';
import * as os from 'os';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../app.module';
import { AllExceptionsFilter } from '../common/filters/all-exceptions.filter';
import { LearningService } from './learning.service';
import { QuizService } from '../practice/quiz.service';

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

describe('Phase 3.7 Backend Critical Stabilization (Real AppModule + MongoDB)', () => {
  jest.setTimeout(60000);

  let mongodProc: ChildProcess | null = null;
  let dbDir = '';
  let app: INestApplication | null = null;
  let connection: Connection | null = null;

  const authHeader = { Authorization: 'Bearer test-token-phase37-learner' };
  let userId = '';
  let courseId!: Types.ObjectId;
  let videoLessonId!: Types.ObjectId;
  let quizLessonId!: Types.ObjectId;
  let draftLessonId!: Types.ObjectId;
  let quizId!: Types.ObjectId;

  beforeAll(async () => {
    const mongoPort = await getFreePort();
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sofe-phase37-mongo-'));

    mongodProc = spawn(
      findMongodExecutable(),
      ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'],
      { stdio: ['ignore', 'ignore', 'ignore'] },
    );

    await waitForPortOpen('127.0.0.1', mongoPort);

    const testConfig: Record<string, unknown> = {
      NODE_ENV: 'development',
      APP_ENV: 'dev',
      PORT: 0,
      MONGODB_URI: `mongodb://127.0.0.1:${mongoPort}/sofe_phase37_int`,
      MONGODB_DB_NAME: 'sofe_phase37_int',
      FIREBASE_PROJECT_ID: 'sofe-test-offline',
      FIREBASE_CLIENT_EMAIL: '',
      FIREBASE_PRIVATE_KEY: '',
      CORS_ORIGINS: 'http://localhost:3000',
      MUX_SIGNING_PRIVATE_KEY:
        '-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----',
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string, defaultValue?: unknown) =>
          key in testConfig ? testConfig[key] : defaultValue,
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    connection = moduleRef.get<Connection>(getConnectionToken());
    const db = connection.db!;
    if (db.databaseName !== 'sofe_phase37_int') {
      throw new Error(`Unsafe DB target: ${db.databaseName}`);
    }

    const sessionRes = await request(app.getHttpServer())
      .post('/api/v1/auth/session')
      .set(authHeader)
      .send({})
      .expect(200);
    userId = sessionRes.body.data.user.id || sessionRes.body.data.user._id;

    const categoryId = new Types.ObjectId();
    const mod1Id = new Types.ObjectId();
    courseId = new Types.ObjectId();
    videoLessonId = new Types.ObjectId();
    quizLessonId = new Types.ObjectId();
    draftLessonId = new Types.ObjectId();
    quizId = new Types.ObjectId();

    await db.collection('courseCategories').insertOne({
      _id: categoryId,
      name: 'Strategy',
      slug: 'strategy',
      order: 1,
    });

    await db.collection('quizzes').insertOne({
      _id: quizId,
      title: 'Phase 3.7 Stabilization Quiz',
      kind: 'lesson_quiz',
      lessonId: quizLessonId,
      passingScorePercent: 80,
      status: 'published',
      questions: [
        {
          id: 'q1',
          text: 'Best PMF indicator?',
          type: 'single',
          options: [
            { id: 'o1', text: 'Cohort retention', isCorrect: true, explanation: 'Retained usage.' },
            { id: 'o2', text: 'Bounce rate', isCorrect: false, explanation: 'Not PMF.' },
          ],
        },
      ],
    });

    await db.collection('courses').insertOne({
      _id: courseId,
      slug: 'phase37-stabilization-course',
      title: 'Stabilization Course',
      thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd',
      categoryId,
      instructorIds: [],
      level: 'beginner',
      status: 'published',
      priceInr: 0,
      stats: { enrolledCount: 0, lessonCount: 2, durationSec: 600 },
      modules: [
        {
          _id: mod1Id,
          title: 'Module 1',
          order: 1,
          lessonIds: [videoLessonId, quizLessonId, draftLessonId],
        },
      ],
    });

    await db.collection('lessons').insertMany([
      {
        _id: videoLessonId,
        courseId,
        moduleId: mod1Id,
        order: 1,
        title: 'Video Lesson',
        type: 'video',
        isFreePreview: false,
        isRequired: true,
        status: 'published',
        durationSec: 600,
        video: { mux: { playbackId: 'pb-37-vid', status: 'ready' } },
      },
      {
        _id: quizLessonId,
        courseId,
        moduleId: mod1Id,
        order: 2,
        title: 'Quiz Lesson',
        type: 'quiz',
        isFreePreview: false,
        isRequired: true,
        status: 'published',
        quiz: { quizId },
      },
      {
        _id: draftLessonId,
        courseId,
        moduleId: mod1Id,
        order: 3,
        title: 'Draft Lesson',
        type: 'reading',
        isFreePreview: false,
        isRequired: false,
        status: 'draft',
      },
    ]);

    await request(app.getHttpServer())
      .post(`/api/v1/courses/${courseId.toString()}/enroll`)
      .set(authHeader)
      .expect(201);
  });

  afterAll(async () => {
    if (connection) {
      await connection.close().catch(() => undefined);
    }
    if (app) {
      await app.close().catch(() => undefined);
    }
    if (mongodProc) {
      mongodProc.kill();
    }
    try {
      fs.rmSync(dbDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  });

  it('wires a real QuizService into LearningService inside AppModule without manual overrides', () => {
    const learningService = app!.get(LearningService);
    const quizService = app!.get(QuizService);
    expect((learningService as unknown as { quizService?: QuizService }).quizService).toBe(
      quizService,
    );
  });

  it('enforces monotonic progress updates and blocks all direct quiz progress mutations', async () => {
    const httpServer = app!.getHttpServer();
    const db = connection!.db!;

    // Complete video lesson
    const completeRes = await request(httpServer)
      .post(`/api/v1/lessons/${videoLessonId.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 600, percent: 100, completed: true })
      .expect(201);
    expect(completeRes.body.data.progress.status).toBe('completed');
    expect(completeRes.body.data.progress.percent).toBe(100);
    expect(completeRes.body.data.enrollmentProgress.percent).toBe(50);

    // Later incomplete / lower update must NOT downgrade completion, watchedSec, or percent
    const downgradeRes = await request(httpServer)
      .post(`/api/v1/lessons/${videoLessonId.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 30, percent: 5, completed: false })
      .expect(201);
    expect(downgradeRes.body.data.progress.status).toBe('completed');
    expect(downgradeRes.body.data.progress.watchedSec).toBe(600);
    expect(downgradeRes.body.data.progress.percent).toBe(100);
    expect(downgradeRes.body.data.enrollmentProgress.percent).toBe(50);

    // Both completed:true and completed:false direct /progress calls on quiz lesson rejected
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLessonId.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 0, percent: 100, completed: true })
      .expect(400);
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLessonId.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 0, percent: 50, completed: false })
      .expect(400);

    const quizProg = await db.collection('lessonProgress').findOne({
      userId: new Types.ObjectId(userId),
      lessonId: quizLessonId,
    });
    expect(quizProg).toBeNull();
  });

  it('grades real lesson quiz, writes YYYY-MM-DD streakDays, updates user streak, and avoids duplicate retake points', async () => {
    const httpServer = app!.getHttpServer();
    const db = connection!.db!;

    // Pass 1 -> awards 50 pts and records YYYY-MM-DD streak
    const pass1 = await request(httpServer)
      .post(`/api/v1/lessons/${quizLessonId.toString()}/quiz/submit?tz=Asia/Kolkata`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }] })
      .expect(201);

    expect(pass1.body.data.passed).toBe(true);
    expect(pass1.body.data.pointsAwarded).toBe(50);
    expect(pass1.body.data.courseCompleted).toBe(true);

    const streakDocs = await db
      .collection('streakDays')
      .find({ userId: new Types.ObjectId(userId) })
      .toArray();
    expect(streakDocs).toHaveLength(1);
    expect(streakDocs[0].dateKey).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(streakDocs[0].dateKey).not.toBe('Asia/Kolkata');

    const userDoc = await db.collection('users').findOne({ _id: new Types.ObjectId(userId) });
    expect(userDoc?.streak?.current).toBe(1);
    expect(userDoc?.streak?.lastActiveDateKey).toBe(streakDocs[0].dateKey);
    expect(userDoc?.pointsBalance).toBe(50);

    // Pass 2 (retake same lesson quiz) -> 0 additional points
    const pass2 = await request(httpServer)
      .post(`/api/v1/lessons/${quizLessonId.toString()}/quiz/submit?tz=Asia/Kolkata`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }] })
      .expect(201);

    expect(pass2.body.data.passed).toBe(true);
    expect(pass2.body.data.pointsAwarded).toBe(0);

    const ledgerCount = await db
      .collection('pointsLedger')
      .countDocuments({ userId: new Types.ObjectId(userId) });
    expect(ledgerCount).toBe(1);
    const userAfterRetake = await db
      .collection('users')
      .findOne({ _id: new Types.ObjectId(userId) });
    expect(userAfterRetake?.pointsBalance).toBe(50);
  });

  it('handles placeholder Mux PEM keys safely in non-prod and excludes unpublished lastLessonId in GET /enrollments', async () => {
    const httpServer = app!.getHttpServer();
    const db = connection!.db!;

    const tokenRes = await request(httpServer)
      .post(`/api/v1/lessons/${videoLessonId.toString()}/playback-token`)
      .set(authHeader)
      .expect(201);
    expect(tokenRes.body.data.playbackId).toBe('pb-37-vid');
    expect(tokenRes.body.data.token.split('.').length).toBe(3);

    await db
      .collection('enrollments')
      .updateOne(
        { userId: new Types.ObjectId(userId), courseId },
        { $set: { 'progress.lastLessonId': draftLessonId } },
      );

    const enrollmentsRes = await request(httpServer)
      .get('/api/v1/enrollments')
      .set(authHeader)
      .expect(200);
    expect(enrollmentsRes.body.data[0].progress.lastLessonId).toBeNull();
  });
});
