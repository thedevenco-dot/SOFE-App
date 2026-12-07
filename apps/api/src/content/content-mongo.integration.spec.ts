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

describe('Phase 2.3 Real MongoDB API Contract Integration', () => {
  jest.setTimeout(60000);

  let mongodProc: ChildProcess | null = null;
  let dbDir = '';
  let app: INestApplication | null = null;
  let connection: Connection | null = null;
  const savedEnv: Record<string, string | undefined> = {};

  const envKeys = [
    'NODE_ENV',
    'APP_ENV',
    'MONGODB_URI',
    'MONGODB_DB_NAME',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY',
    'CORS_ORIGINS',
  ];

  const authHeader = { Authorization: 'Bearer test-token-phase23-learner' };
  let seededUserId = '';
  const courseSlug1 = 'phase23-venture-fundraising';

  beforeAll(async () => {
    for (const key of envKeys) {
      savedEnv[key] = process.env[key];
    }

    const mongoPort = await getFreePort();
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sofe-phase23-mongo-'));
    const mongodBin = findMongodExecutable();

    mongodProc = spawn(
      mongodBin,
      ['--dbpath', dbDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'],
      { stdio: ['ignore', 'ignore', 'ignore'] },
    );

    await waitForPortOpen('127.0.0.1', mongoPort);

    process.env['NODE_ENV'] = 'development';
    process.env['APP_ENV'] = 'dev';
    process.env['MONGODB_URI'] = `mongodb://127.0.0.1:${mongoPort}/sofe_phase23_int`;
    process.env['MONGODB_DB_NAME'] = 'sofe_phase23_int';
    process.env['FIREBASE_PROJECT_ID'] = 'sofe-test-offline';
    process.env['FIREBASE_CLIENT_EMAIL'] = '';
    process.env['FIREBASE_PRIVATE_KEY'] = '';
    process.env['CORS_ORIGINS'] = 'http://localhost:3000,http://localhost:3001';

    const testConfig: Record<string, unknown> = {
      NODE_ENV: 'development',
      APP_ENV: 'dev',
      PORT: 0,
      MONGODB_URI: `mongodb://127.0.0.1:${mongoPort}/sofe_phase23_int`,
      MONGODB_DB_NAME: 'sofe_phase23_int',
      FIREBASE_PROJECT_ID: 'sofe-test-offline',
      FIREBASE_CLIENT_EMAIL: '',
      FIREBASE_PRIVATE_KEY: '',
      CORS_ORIGINS: 'http://localhost:3000,http://localhost:3001',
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
    const db = connection.db;
    if (!db || db.databaseName !== 'sofe_phase23_int') {
      throw new Error(`Unsafe DB target detected: ${db?.databaseName}`);
    }
    const catFundraisingId = new Types.ObjectId();
    const catProductId = new Types.ObjectId();
    const instructorId = new Types.ObjectId();
    const topicId = new Types.ObjectId();
    const otherTopicId = new Types.ObjectId();
    const authorId = new Types.ObjectId();

    await db.collection('courseCategories').insertMany([
      { _id: catFundraisingId, name: 'Fundraising', slug: 'fundraising', order: 1 },
      { _id: catProductId, name: 'Product', slug: 'product', order: 2 },
    ]);

    await db.collection('instructors').insertOne({
      _id: instructorId,
      name: 'Ananya Rao',
      title: 'Managing Partner at SeedEdge',
      bio: 'Backed 35+ pre-seed founders.',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300',
      links: ['https://linkedin.com/in/ananyarao'],
    });

    await db.collection('topics').insertMany([
      { _id: topicId, name: 'Fundraising', slug: 'fundraising', isTab: true, order: 1 },
      { _id: otherTopicId, name: 'Engineering', slug: 'engineering', isTab: true, order: 2 },
    ]);

    await db.collection('authors').insertOne({
      _id: authorId,
      name: 'Vikram Sethi',
      title: 'Editorial Lead',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
    });

    const course1Id = new Types.ObjectId();
    const paidCourseId = new Types.ObjectId();
    const draftCourseId = new Types.ObjectId();
    const mod1Id = new Types.ObjectId();
    const lesson1Id = new Types.ObjectId();
    const lesson2Id = new Types.ObjectId();
    const draftLessonId = new Types.ObjectId();
    const paidLessonId = new Types.ObjectId();
    const quiz1Id = new Types.ObjectId();
    const unrelatedQuizId = new Types.ObjectId();
    const t0 = new Date('2026-11-01T10:00:00.000Z');
    const t1 = new Date('2026-11-02T10:00:00.000Z');
    const t2 = new Date('2026-11-03T10:00:00.000Z');

    await db.collection('courses').insertMany([
      {
        _id: course1Id,
        slug: courseSlug1,
        title: 'Seed Fundraising Mastery',
        subtitle: 'Pitching angels and seed funds',
        thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        categoryId: catFundraisingId,
        instructorIds: [instructorId],
        tags: ['seed', 'fundraising'],
        level: 'beginner',
        language: 'en',
        priceInr: 0,
        status: 'published',
        publishedAt: t2,
        createdAt: t2,
        updatedAt: t2,
        modules: [
          {
            _id: mod1Id,
            title: 'Module 1',
            order: 1,
            lessonIds: [lesson1Id, lesson2Id],
          },
        ],
        stats: { enrolledCount: 0, ratingAvg: 0, ratingCount: 0, lessonCount: 2, durationSec: 600 },
      },
      {
        _id: new Types.ObjectId(),
        slug: 'phase23-seed-deck-lab',
        title: 'Seed Deck Story Lab',
        subtitle: 'Structuring investor decks',
        thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        categoryId: catFundraisingId,
        instructorIds: [instructorId],
        tags: ['seed', 'deck'],
        level: 'beginner',
        language: 'en',
        priceInr: 0,
        status: 'published',
        publishedAt: t1,
        createdAt: t1,
        updatedAt: t1,
        modules: [],
        stats: { enrolledCount: 0, ratingAvg: 0, ratingCount: 0, lessonCount: 0, durationSec: 0 },
      },
      {
        _id: paidCourseId,
        slug: 'phase23-paid-product-course',
        title: 'Paid Product Scale',
        subtitle: 'Enterprise roadmap execution',
        thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        categoryId: catProductId,
        instructorIds: [instructorId],
        tags: ['product'],
        level: 'advanced',
        language: 'en',
        priceInr: 4999,
        status: 'published',
        publishedAt: t0,
        createdAt: t0,
        updatedAt: t0,
        modules: [],
        stats: { enrolledCount: 0, ratingAvg: 0, ratingCount: 0, lessonCount: 1, durationSec: 300 },
      },
      {
        _id: draftCourseId,
        slug: 'phase31-draft-course',
        title: 'Unpublished Draft Course',
        subtitle: 'Should stay hidden',
        thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        categoryId: catProductId,
        instructorIds: [instructorId],
        tags: ['draft'],
        level: 'beginner',
        language: 'en',
        priceInr: 0,
        status: 'draft',
        modules: [],
        stats: { enrolledCount: 0, ratingAvg: 0, ratingCount: 0, lessonCount: 0, durationSec: 0 },
      },
    ]);

    await db.collection('lessons').insertMany([
      {
        _id: lesson1Id,
        courseId: course1Id,
        moduleId: mod1Id,
        order: 1,
        title: 'Lesson 1: Pitch Narrative',
        type: 'reading',
        isFreePreview: true,
        isRequired: true,
        status: 'published',
        durationSec: 300,
        reading: { bodyHtml: '<p>Pitch narrative guide</p>' },
      },
      {
        _id: lesson2Id,
        courseId: course1Id,
        moduleId: mod1Id,
        order: 2,
        title: 'Lesson 2: Fundraising Quiz',
        type: 'quiz',
        isFreePreview: false,
        isRequired: true,
        status: 'published',
        durationSec: 300,
        quiz: { quizId: quiz1Id },
      },
      {
        _id: draftLessonId,
        courseId: course1Id,
        moduleId: mod1Id,
        order: 3,
        title: 'Lesson 3: Draft Only',
        type: 'reading',
        isFreePreview: false,
        isRequired: true,
        status: 'draft',
        durationSec: 120,
        reading: { bodyHtml: '<p>Hidden draft</p>' },
      },
      {
        _id: paidLessonId,
        courseId: paidCourseId,
        moduleId: new Types.ObjectId(),
        order: 1,
        title: 'Paid Lesson 1',
        type: 'reading',
        isFreePreview: false,
        isRequired: true,
        status: 'published',
        durationSec: 300,
        reading: { bodyHtml: '<p>Paid content</p>' },
      },
    ]);

    await db.collection('quizzes').insertMany([
      {
        _id: quiz1Id,
        title: 'Fundraising Readiness Check',
        kind: 'lesson_quiz',
        lessonId: lesson2Id,
        status: 'published',
        passingScorePercent: 80,
        questions: [
          {
            id: 'q1',
            text: 'What proves early product-market pull?',
            type: 'single',
            options: [
              {
                id: 'opt_a',
                text: 'Strong cohort retention & organic referrals',
                isCorrect: true,
                explanation: 'Retention and organic pull confirm real user value.',
              },
              {
                id: 'opt_b',
                text: 'Vanity ad impressions',
                isCorrect: false,
                explanation: 'Impressions alone do not prove retention.',
              },
            ],
          },
        ],
      },
      {
        _id: unrelatedQuizId,
        title: 'Unrelated Quiz',
        kind: 'topic_drill',
        status: 'published',
        passingScorePercent: 80,
        questions: [
          {
            id: 'uq1',
            text: 'Unrelated?',
            type: 'single',
            options: [{ id: 'uopt_1', text: 'Yes', isCorrect: true }],
          },
        ],
      },
    ]);

    await db.collection('articles').insertMany([
      {
        slug: 'seed-notes-part-1',
        title: 'Seed Round Checklist Part 1',
        excerpt: 'Capital strategy',
        bodyHtml: '<p>Seed 1</p>',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        primaryTopicId: topicId,
        topicIds: [topicId],
        authorId,
        status: 'published',
        publishedAt: t2,
      },
      {
        slug: 'seed-notes-part-2',
        title: 'Seed Round Checklist Part 2',
        excerpt: 'Term sheets',
        bodyHtml: '<p>Seed 2</p>',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        primaryTopicId: topicId,
        topicIds: [topicId],
        authorId,
        status: 'published',
        publishedAt: t1,
      },
      {
        slug: 'infra-scaling-notes',
        title: 'Kubernetes Scaling Guide',
        excerpt: 'Infra engineering',
        bodyHtml: '<p>Infra</p>',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        primaryTopicId: otherTopicId,
        topicIds: [otherTopicId],
        authorId,
        status: 'published',
        publishedAt: t0,
      },
    ]);

    await db.collection('books').insertMany([
      {
        slug: 'seed-book-1',
        title: 'Zero to One Playbook',
        author: 'Peter T',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        format: 'summary',
        isFree: true,
        categoryId: catFundraisingId,
        status: 'published',
        publishedAt: t2,
      },
      {
        slug: 'seed-book-2',
        title: 'Venture Deals Summary',
        author: 'Brad F',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        format: 'summary',
        isFree: true,
        categoryId: catFundraisingId,
        status: 'published',
        publishedAt: t1,
      },
      {
        slug: 'paid-pdf-book',
        title: 'Enterprise Sales Manual',
        author: 'Author C',
        coverUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
        format: 'pdf',
        isFree: false,
        categoryId: catProductId,
        status: 'published',
        publishedAt: t0,
      },
    ]);

    await db.collection('videos').insertMany([
      {
        slug: 'pitch-video-1',
        title: 'How to Pitch Seed Investors',
        description: 'Pitch breakdown',
        topicIds: [topicId],
        isFree: true,
        status: 'published',
        publishedAt: t2,
      },
      {
        slug: 'pitch-video-2',
        title: 'Seed Investor Q&A Drills',
        description: 'Q&A prep',
        topicIds: [topicId],
        isFree: true,
        status: 'published',
        publishedAt: t1,
      },
      {
        slug: 'paid-eng-video',
        title: 'Distributed Systems Deep Dive',
        description: 'Engineering architecture',
        topicIds: [otherTopicId],
        isFree: false,
        status: 'published',
        publishedAt: t0,
      },
    ]);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (mongodProc) {
      mongodProc.kill();
    }
    await new Promise((r) => setTimeout(r, 400));
    if (dbDir && fs.existsSync(dbDir)) {
      fs.rmSync(dbDir, { recursive: true, force: true });
    }
    for (const key of envKeys) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it('populates instructorIds objects on course list, course detail, and enrollment responses', async () => {
    const httpServer = app!.getHttpServer();

    const listRes = await request(httpServer).get('/api/v1/courses').expect(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    const matchingCourse = (listRes.body.data as Array<Record<string, unknown>>).find(
      (c) => c.slug === courseSlug1,
    );
    expect(matchingCourse).toBeDefined();
    const listInstructor = (matchingCourse?.instructorIds as Array<Record<string, unknown>>)?.[0];
    expect(typeof listInstructor).toBe('object');
    expect(listInstructor).toMatchObject({
      name: 'Ananya Rao',
      title: 'Managing Partner at SeedEdge',
      avatarUrl: expect.stringContaining('https://'),
    });
    expect(typeof listInstructor._id).toBe('string');

    const detailRes = await request(httpServer).get(`/api/v1/courses/${courseSlug1}`).expect(200);
    const detailInstructor = detailRes.body.data.instructorIds[0];
    expect(typeof detailInstructor).toBe('object');
    expect(detailInstructor).toMatchObject({
      name: 'Ananya Rao',
      title: 'Managing Partner at SeedEdge',
      avatarUrl: expect.stringContaining('https://'),
    });

    // Create learner session & enroll in course
    const sessionRes = await request(httpServer)
      .post('/api/v1/auth/session')
      .set(authHeader)
      .send({})
      .expect(200);
    seededUserId = sessionRes.body.data.user._id;

    // Before explicit enrollment on free course:
    // non-preview curriculum & non-preview quiz lesson are gated; free preview is allowed
    const db = connection!.db!;
    const lessonDocs = await db
      .collection('lessons')
      .find({ courseId: (await db.collection('courses').findOne({ slug: courseSlug1 }))!._id })
      .toArray();
    const previewDoc = lessonDocs.find((l) => l.isFreePreview === true)!;
    const quizDoc = lessonDocs.find((l) => l.type === 'quiz')!;
    const draftDoc = lessonDocs.find((l) => l.status === 'draft')!;

    await request(httpServer)
      .get(`/api/v1/courses/${courseSlug1}/curriculum`)
      .set(authHeader)
      .expect(403);
    await request(httpServer)
      .get(`/api/v1/lessons/${quizDoc._id.toString()}`)
      .set(authHeader)
      .expect(403);
    await request(httpServer)
      .get(`/api/v1/lessons/${previewDoc._id.toString()}`)
      .set(authHeader)
      .expect(200);

    // Draft course & draft lesson remain 404
    await request(httpServer)
      .post('/api/v1/courses/phase31-draft-course/enroll')
      .set(authHeader)
      .expect(404);
    await request(httpServer)
      .get(`/api/v1/lessons/${draftDoc._id.toString()}`)
      .set(authHeader)
      .expect(404);

    // Paid course cannot be free-enrolled or bypassed
    const paidErr = await request(httpServer)
      .post('/api/v1/courses/phase23-paid-product-course/enroll')
      .set(authHeader)
      .expect(400);
    expect(paidErr.body.error.code).toBe('PAYMENT_FAILED');
    const paidLesson = await db.collection('lessons').findOne({ title: 'Paid Lesson 1' });
    await request(httpServer)
      .get(`/api/v1/lessons/${paidLesson!._id.toString()}`)
      .set(authHeader)
      .expect(403);

    // Idempotent free-course enrollment
    await request(httpServer)
      .post(`/api/v1/courses/${courseSlug1}/enroll`)
      .set(authHeader)
      .expect(201);
    await request(httpServer)
      .post(`/api/v1/courses/${courseSlug1}/enroll`)
      .set(authHeader)
      .expect(201);

    const updatedCourse = await db.collection('courses').findOne({ slug: courseSlug1 });
    expect(updatedCourse?.stats?.enrolledCount).toBe(1);

    const enrollmentsRes = await request(httpServer)
      .get('/api/v1/enrollments')
      .set(authHeader)
      .expect(200);
    expect(enrollmentsRes.body.data).toHaveLength(1);
    const enrolledInstructor = enrollmentsRes.body.data[0].courseId.instructorIds[0];
    expect(typeof enrolledInstructor).toBe('object');
    expect(enrolledInstructor).toMatchObject({
      name: 'Ananya Rao',
      title: 'Managing Partner at SeedEdge',
      avatarUrl: expect.stringContaining('https://'),
    });
  });

  it('routes /courses/continue to LearningCoursesController without breaking :slug or auth', async () => {
    const httpServer = app!.getHttpServer();

    await request(httpServer).get('/api/v1/courses/continue').expect(401);

    const continueRes = await request(httpServer)
      .get('/api/v1/courses/continue')
      .set(authHeader)
      .expect(200);
    expect(continueRes.body.data).toBeDefined();
    expect(continueRes.body.data.lesson.title).toBe('Lesson 1: Pitch Narrative');

    const slugRes = await request(httpServer).get(`/api/v1/courses/${courseSlug1}`).expect(200);
    expect(slugRes.body.data.slug).toBe(courseSlug1);

    const missingRes = await request(httpServer)
      .get('/api/v1/courses/does-not-exist-slug')
      .expect(404);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');
  });

  it('computes accurate filtered meta.total across multi-page cursor pagination for all catalog endpoints', async () => {
    const httpServer = app!.getHttpServer();

    // Courses: 2 matching free beginner fundraising "Seed" courses out of 3 total published
    const cPage1 = await request(httpServer)
      .get('/api/v1/courses?category=fundraising&level=beginner&price=free&q=Seed&limit=1')
      .expect(200);
    expect(cPage1.body.data).toHaveLength(1);
    expect(cPage1.body.meta.total).toBe(2);
    expect(cPage1.body.meta.nextCursor).toBeTruthy();

    const cPage2 = await request(httpServer)
      .get(
        `/api/v1/courses?category=fundraising&level=beginner&price=free&q=Seed&limit=1&cursor=${encodeURIComponent(cPage1.body.meta.nextCursor)}`,
      )
      .expect(200);
    expect(cPage2.body.data).toHaveLength(1);
    expect(cPage2.body.meta.total).toBe(2);
    expect(cPage2.body.data[0].slug).not.toBe(cPage1.body.data[0].slug);

    // Articles: 2 matching topic=fundraising & q=Seed out of 3 total published
    const aPage1 = await request(httpServer)
      .get('/api/v1/articles?topic=fundraising&q=Seed&limit=1')
      .expect(200);
    expect(aPage1.body.data).toHaveLength(1);
    expect(aPage1.body.meta.total).toBe(2);
    const aPage2 = await request(httpServer)
      .get(
        `/api/v1/articles?topic=fundraising&q=Seed&limit=1&cursor=${encodeURIComponent(aPage1.body.meta.nextCursor)}`,
      )
      .expect(200);
    expect(aPage2.body.data).toHaveLength(1);
    expect(aPage2.body.meta.total).toBe(2);

    // Books: 2 matching category=fundraising & format=summary & price=free out of 3 total published
    const bPage1 = await request(httpServer)
      .get('/api/v1/books?category=fundraising&format=summary&price=free&limit=1')
      .expect(200);
    expect(bPage1.body.data).toHaveLength(1);
    expect(bPage1.body.meta.total).toBe(2);
    const bPage2 = await request(httpServer)
      .get(
        `/api/v1/books?category=fundraising&format=summary&price=free&limit=1&cursor=${encodeURIComponent(bPage1.body.meta.nextCursor)}`,
      )
      .expect(200);
    expect(bPage2.body.data).toHaveLength(1);
    expect(bPage2.body.meta.total).toBe(2);

    // Videos: 2 matching topic=fundraising & price=free & q=Seed/Pitch? (both have "Seed" and "Pitch" -> let's query q=Investors/Pitch -> Pitch matches both; Wait: titles are 'How to Pitch Seed Investors' & 'Seed Investor Q&A Drills' -> q=Seed matches both!)
    const vPage1 = await request(httpServer)
      .get('/api/v1/videos?topic=fundraising&price=free&q=Seed&limit=1')
      .expect(200);
    expect(vPage1.body.data).toHaveLength(1);
    expect(vPage1.body.meta.total).toBe(2);
    const vPage2 = await request(httpServer)
      .get(
        `/api/v1/videos?topic=fundraising&price=free&q=Seed&limit=1&cursor=${encodeURIComponent(vPage1.body.meta.nextCursor)}`,
      )
      .expect(200);
    expect(vPage2.body.data).toHaveLength(1);
    expect(vPage2.body.meta.total).toBe(2);
  });

  it('permits suspended learner GET routes and blocks writes with 403 ACCOUNT_SUSPENDED', async () => {
    const httpServer = app!.getHttpServer();

    const db = connection?.db;
    if (!db) throw new Error('Missing MongoDB connection');
    await db
      .collection('users')
      .updateOne({ _id: new Types.ObjectId(seededUserId) }, { $set: { status: 'suspended' } });

    const meRes = await request(httpServer).get('/api/v1/me').set(authHeader).expect(200);
    expect(meRes.body.data.status).toBe('suspended');

    await request(httpServer).get('/api/v1/courses/continue').set(authHeader).expect(200);

    const writeRes = await request(httpServer)
      .post('/api/v1/home/vision-board')
      .set(authHeader)
      .send({
        imageUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd',
        caption: 'Suspended write attempt',
      })
      .expect(403);
    expect(writeRes.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('enforces server-side quiz grading, rejects fabricated/invalid/unrelated submissions, and updates completion', async () => {
    const httpServer = app!.getHttpServer();
    const db = connection!.db!;

    // Restore active status for seededUserId so full quiz + completion flow runs
    await db
      .collection('users')
      .updateOne({ _id: new Types.ObjectId(seededUserId) }, { $set: { status: 'active' } });

    const courseDoc = await db.collection('courses').findOne({ slug: courseSlug1 });
    const lessons = await db
      .collection('lessons')
      .find({ courseId: courseDoc!._id, status: 'published' })
      .toArray();
    const readingLesson = lessons.find((l) => l.type === 'reading')!;
    const quizLesson = lessons.find((l) => l.type === 'quiz')!;
    const boundQuizId = quizLesson.quiz.quizId.toString();
    const unrelatedQuiz = await db.collection('quizzes').findOne({ title: 'Unrelated Quiz' });

    // Unenrolled second user cannot access or submit quiz lesson
    const unauthHeader = { Authorization: 'Bearer test-token-phase31-other-user' };
    await request(httpServer).post('/api/v1/auth/session').set(unauthHeader).send({}).expect(200);
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(unauthHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }] })
      .expect(403);

    // Direct /quizzes/:id endpoint rejects lesson-bound quizzes
    await request(httpServer).get(`/api/v1/quizzes/${boundQuizId}`).set(authHeader).expect(403);
    await request(httpServer)
      .post(`/api/v1/quizzes/${boundQuizId}/submit`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }] })
      .expect(403);

    // GET /lessons/:id returns sanitized quiz questions without isCorrect or explanation
    const lessonDetail = await request(httpServer)
      .get(`/api/v1/lessons/${quizLesson._id.toString()}`)
      .set(authHeader)
      .expect(200);
    expect(lessonDetail.body.data.quiz.questions).toHaveLength(1);
    expect(lessonDetail.body.data.quiz.questions[0].options[0].isCorrect).toBeUndefined();
    expect(lessonDetail.body.data.quiz.questions[0].options[0].explanation).toBeUndefined();

    // Fabricated client score rejected
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(authHeader)
      .send({ score: 100 })
      .expect(400);

    // Invalid option ID rejected
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['nonexistent_opt'] }] })
      .expect(400);

    // Unrelated quizId rejected
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(authHeader)
      .send({
        quizId: unrelatedQuiz!._id.toString(),
        answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }],
      })
      .expect(403);

    // Direct progress completion on quiz lesson rejected
    await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 0, percent: 100, completed: true })
      .expect(400);

    // Incorrect answer graded 0%, passed=false, answer key omitted, progress in_progress
    const failRes = await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['opt_b'] }] })
      .expect(201);
    expect(failRes.body.data.score).toBe(0);
    expect(failRes.body.data.passed).toBe(false);
    expect(failRes.body.data.questionsResult[0].correctOptionIds).toBeUndefined();
    expect(failRes.body.data.questionsResult[0].explanation).toBeTruthy();

    // Complete lesson 1 (reading), then pass lesson 2 (quiz) -> 100% course completion
    await request(httpServer)
      .post(`/api/v1/lessons/${readingLesson._id.toString()}/progress`)
      .set(authHeader)
      .send({ watchedSec: 120, percent: 100, completed: true })
      .expect(201);

    const passRes = await request(httpServer)
      .post(`/api/v1/lessons/${quizLesson._id.toString()}/quiz/submit`)
      .set(authHeader)
      .send({ answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }] })
      .expect(201);
    expect(passRes.body.data.score).toBe(100);
    expect(passRes.body.data.passed).toBe(true);
    expect(passRes.body.data.progress.status).toBe('completed');
    expect(passRes.body.data.progress.quizScore).toBe(100);
    expect(passRes.body.data.enrollmentProgress.percent).toBe(100);
    expect(passRes.body.data.courseCompleted).toBe(true);

    const attemptsCount = await db
      .collection('practiceAttempts')
      .countDocuments({ userId: new Types.ObjectId(seededUserId), quizId: quizLesson.quiz.quizId });
    expect(attemptsCount).toBe(2);
  });
});
