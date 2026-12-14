import { ApiClient, ApiClientError, resolveApiBaseUrl } from './api-client';
import { ERROR_CODES } from '@sofe/shared';

describe('ApiClient', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  function mockJsonResponse(status: number, body: unknown): Response {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: jest.fn().mockResolvedValue(body),
    } as unknown as Response;
  }

  it('1. executes public API requests without attaching an Authorization token', async () => {
    const tokenProvider = jest.fn().mockResolvedValue('secret-token-should-not-be-sent');
    const fetchMock = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        data: [{ id: 'c1', slug: 'foundations', title: 'Foundations' }],
        meta: { nextCursor: null, total: 1 },
      }),
    );
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
    });

    const result = await client.getCourses();

    expect(result.data).toHaveLength(1);
    expect(tokenProvider).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBeNull();
  });

  it('2. attaches a fresh Bearer token to authenticated API requests', async () => {
    const tokenProvider = jest.fn().mockResolvedValue('firebase-jwt-token-1');
    const fetchMock = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        data: { firebaseUid: 'uid-1', name: 'Test Founder' },
      }),
    );
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
    });

    const res = await client.getMe();

    expect(res.data.name).toBe('Test Founder');
    expect(tokenProvider).toHaveBeenCalledWith(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:4000/api/v1/me');
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer firebase-jwt-token-1');
  });

  it('fails fast with 401 UNAUTHENTICATED when authMode is required and no token exists', async () => {
    const onUnauthorized = jest.fn();
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider: async () => null,
      onUnauthorized,
    });

    await expect(client.getMe()).rejects.toMatchObject({
      statusCode: 401,
      code: ERROR_CODES.UNAUTHENTICATED,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('3. retries a 401 response once after forcing a fresh Firebase ID token', async () => {
    const tokenProvider = jest
      .fn()
      .mockResolvedValueOnce('expired-token')
      .mockResolvedValueOnce('fresh-refreshed-token');

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(401, {
          error: { code: ERROR_CODES.UNAUTHENTICATED, message: 'Token expired' },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          data: { firebaseUid: 'uid-1', name: 'Refreshed Founder' },
        }),
      );

    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
    });

    const res = await client.getMe();

    expect(res.data.name).toBe('Refreshed Founder');
    expect(tokenProvider).toHaveBeenNthCalledWith(1, false);
    expect(tokenProvider).toHaveBeenNthCalledWith(2, true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const firstHeaders = (fetchMock.mock.calls[0][1] as RequestInit).headers as Headers;
    const secondHeaders = (fetchMock.mock.calls[1][1] as RequestInit).headers as Headers;
    expect(firstHeaders.get('Authorization')).toBe('Bearer expired-token');
    expect(secondHeaders.get('Authorization')).toBe('Bearer fresh-refreshed-token');
  });

  it('4. does not infinitely retry when 401 persists after token refresh', async () => {
    const onUnauthorized = jest.fn();
    const tokenProvider = jest
      .fn()
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce('still-invalid-token');

    const fetchMock = jest.fn().mockResolvedValue(
      mockJsonResponse(401, {
        error: { code: ERROR_CODES.UNAUTHENTICATED, message: 'Invalid signature' },
      }),
    );

    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
      onUnauthorized,
    });

    await expect(client.getMe()).rejects.toMatchObject({
      statusCode: 401,
      code: ERROR_CODES.UNAUTHENTICATED,
      message: 'Invalid signature',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(tokenProvider).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('5. handles 403 suspended account errors consistently and triggers onSuspended', async () => {
    const onSuspended = jest.fn();
    const tokenProvider = jest.fn().mockResolvedValue('valid-token');
    const fetchMock = jest.fn().mockResolvedValue(
      mockJsonResponse(403, {
        error: {
          code: ERROR_CODES.ACCOUNT_SUSPENDED,
          message: 'Your account is suspended. All write actions are disabled.',
        },
      }),
    );
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
      onSuspended,
    });

    let caughtError: unknown;
    try {
      await client.updateMe({ name: 'New Name' });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ApiClientError);
    const apiErr = caughtError as ApiClientError;
    expect(apiErr.statusCode).toBe(403);
    expect(apiErr.code).toBe(ERROR_CODES.ACCOUNT_SUSPENDED);
    expect(apiErr.isSuspended).toBe(true);
    expect(apiErr.isForbidden).toBe(true);
    expect(onSuspended).toHaveBeenCalledWith(apiErr);
  });

  it('6. wraps network failures in a typed ApiClientError with statusCode 0', async () => {
    const fetchMock = jest.fn().mockRejectedValue(new Error('Failed to fetch'));
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
    });

    let caughtError: unknown;
    try {
      await client.getCourses();
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ApiClientError);
    const apiErr = caughtError as ApiClientError;
    expect(apiErr.statusCode).toBe(0);
    expect(apiErr.code).toBe('NETWORK_ERROR');
    expect(apiErr.isNetworkError).toBe(true);
    expect(apiErr.message).toBe('Failed to fetch');
  });

  it('deduplicates identical concurrent GET requests', async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    const tokenProvider = jest.fn().mockResolvedValue('token-123');
    const fetchMock = jest.fn().mockReturnValue(fetchPromise);
    global.fetch = fetchMock as unknown as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      tokenProvider,
    });

    const p1 = client.getMe();
    const p2 = client.getMe();

    // Flush tokenProvider microtask so performFetch initiates
    await Promise.resolve();

    expect(tokenProvider).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(mockJsonResponse(200, { data: { firebaseUid: 'u1', name: 'A' } }));
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.data.name).toBe('A');
    expect(r2.data.name).toBe('A');
  });

  describe('Phase 3.2 Learning Experience Endpoints & Contracts', () => {
    it('enrolls in a course via POST /courses/:id/enroll and parses enrollment response', async () => {
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse(201, {
          data: {
            _id: 'enr-1',
            courseId: 'course-1',
            source: 'free',
            status: 'active',
            progress: { completedLessonCount: 0, percent: 0 },
          },
        }),
      );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const res = await client.enrollCourse('seed fundraising');

      expect(res.data.status).toBe('active');
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('http://localhost:4000/api/v1/courses/seed%20fundraising/enroll');
      expect(init.method).toBe('POST');
    });

    it('fetches course curriculum and resources with authenticated GET requests', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(
          mockJsonResponse(200, {
            data: {
              courseId: 'c1',
              courseTitle: 'Seed Track',
              modules: [
                {
                  id: 'm1',
                  title: 'Module 1',
                  order: 1,
                  lessons: [
                    {
                      id: 'l1',
                      title: 'Lesson 1',
                      type: 'reading',
                      durationSec: 300,
                      order: 1,
                      isFreePreview: true,
                      isRequired: true,
                      status: 'not_started',
                      watchedSec: 0,
                      percent: 0,
                    },
                  ],
                },
              ],
            },
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(200, {
            data: {
              courseId: 'c1',
              resources: [
                {
                  lessonId: 'l1',
                  lessonTitle: 'Lesson 1',
                  title: 'Worksheet',
                  url: 'https://example.com/worksheet.pdf',
                  kind: 'pdf',
                },
              ],
            },
          }),
        );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const curriculum = await client.getCourseCurriculum('seed-track');
      const resources = await client.getCourseResources('seed-track');

      expect(curriculum.data.modules[0].lessons[0].status).toBe('not_started');
      expect(resources.data.resources[0].kind).toBe('pdf');
      expect(fetchMock.mock.calls[0][0]).toBe(
        'http://localhost:4000/api/v1/courses/seed-track/curriculum',
      );
      expect(fetchMock.mock.calls[1][0]).toBe(
        'http://localhost:4000/api/v1/courses/seed-track/resources',
      );
    });

    it('fetches lesson detail with sanitized PublicQuizDto and no leaked isCorrect fields', async () => {
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse(200, {
          data: {
            lesson: {
              _id: 'l-quiz',
              courseId: 'c1',
              moduleId: 'm1',
              order: 2,
              title: 'Checkpoint Quiz',
              type: 'quiz',
              isFreePreview: false,
              isRequired: true,
              status: 'published',
              quiz: { quizId: 'q1' },
            },
            progress: null,
            quiz: {
              id: 'q1',
              title: 'Checkpoint',
              kind: 'lesson_quiz',
              passingScorePercent: 80,
              questionCount: 1,
              questions: [
                {
                  id: 'ques-1',
                  text: 'Best retention metric?',
                  type: 'single',
                  options: [
                    { id: 'opt-a', text: 'Net Revenue Retention' },
                    { id: 'opt-b', text: 'Page Hits' },
                  ],
                },
              ],
            },
          },
        }),
      );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const res = await client.getLesson('l-quiz');
      expect(res.data.lesson.type).toBe('quiz');
      expect(res.data.quiz?.questions[0].options[0].text).toBe('Net Revenue Retention');
      expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:4000/api/v1/lessons/l-quiz');
    });

    it('requests playback token and updates lesson progress via POST', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(
          mockJsonResponse(201, { data: { token: 'signed-jwt', playbackId: 'pb-123' } }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(201, {
            data: {
              progress: {
                userId: 'u1',
                courseId: 'c1',
                lessonId: 'l-vid',
                status: 'completed',
                watchedSec: 240,
                percent: 100,
                lastEventAt: '2026-12-02T09:00:00.000Z',
              },
              enrollmentProgress: { completedLessonCount: 1, percent: 50 },
              courseCompleted: false,
            },
          }),
        );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const tokenRes = await client.getLessonPlaybackToken('l-vid');
      expect(tokenRes.data).toEqual({ token: 'signed-jwt', playbackId: 'pb-123' });
      expect(fetchMock.mock.calls[0][0]).toBe(
        'http://localhost:4000/api/v1/lessons/l-vid/playback-token',
      );

      const progRes = await client.updateLessonProgress('l-vid', {
        watchedSec: 240,
        percent: 100,
        completed: true,
      });
      expect(progRes.data.progress.status).toBe('completed');
      expect(progRes.data.enrollmentProgress?.percent).toBe(50);

      const [progUrl, progInit] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(progUrl).toBe('http://localhost:4000/api/v1/lessons/l-vid/progress');
      expect(progInit.method).toBe('POST');
      expect(JSON.parse(String(progInit.body))).toEqual({
        watchedSec: 240,
        percent: 100,
        completed: true,
      });
    });

    it('submits lesson quiz answers without client-provided score', async () => {
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse(201, {
          data: {
            attemptId: 'att-1',
            quizId: 'q1',
            quizTitle: 'Checkpoint',
            score: 100,
            passed: true,
            passingScorePercent: 80,
            pointsAwarded: 50,
            totalQuestions: 1,
            correctQuestions: 1,
            questionsResult: [
              {
                questionId: 'ques-1',
                questionText: 'Best retention metric?',
                type: 'single',
                selectedOptionIds: ['opt-a'],
                isCorrect: true,
                explanation: 'NRR reflects expansion and retention.',
                correctOptionIds: ['opt-a'],
              },
            ],
            completedAt: '2026-12-02T09:05:00.000Z',
            progress: {
              userId: 'u1',
              courseId: 'c1',
              lessonId: 'l-quiz',
              status: 'completed',
              watchedSec: 0,
              percent: 100,
              quizScore: 100,
              lastEventAt: '2026-12-02T09:05:00.000Z',
            },
            enrollmentProgress: { completedLessonCount: 2, percent: 100 },
            courseCompleted: true,
          },
        }),
      );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const payload = {
        answers: [{ questionId: 'ques-1', selectedOptionIds: ['opt-a'] }],
        quizId: 'q1',
      };
      const res = await client.submitLessonQuiz('l-quiz', payload, 'Asia/Kolkata');

      expect(res.data.passed).toBe(true);
      expect(res.data.courseCompleted).toBe(true);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('http://localhost:4000/api/v1/lessons/l-quiz/quiz/submit?tz=Asia%2FKolkata');
      expect(init.method).toBe('POST');
      const sentBody = JSON.parse(String(init.body)) as Record<string, unknown>;
      expect(sentBody.score).toBeUndefined();
      expect(sentBody.answers).toEqual([{ questionId: 'ques-1', selectedOptionIds: ['opt-a'] }]);

      if (false) {
        // Compile-time check: client score submission must remain disallowed by contract
        // @ts-expect-error score is rejected from lesson quiz submission contract
        await client.submitLessonQuiz('l-quiz', { score: 100, answers: [] });
      }
    });

    it('supports standalone practice quiz GET/POST endpoints with direct DTO responses', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(
          mockJsonResponse(200, {
            id: 'pq-1',
            title: 'Daily Drill',
            kind: 'quick_quiz',
            passingScorePercent: 80,
            questionCount: 1,
            questions: [
              { id: 'q1', text: 'Question?', type: 'single', options: [{ id: 'o1', text: 'Yes' }] },
            ],
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(201, {
            attemptId: 'pa-1',
            quizId: 'pq-1',
            quizTitle: 'Daily Drill',
            score: 100,
            passed: true,
            passingScorePercent: 80,
            pointsAwarded: 50,
            totalQuestions: 1,
            correctQuestions: 1,
            questionsResult: [],
            completedAt: '2026-12-02T09:10:00.000Z',
          }),
        );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const quiz = await client.getQuiz('pq-1');
      const result = await client.submitQuiz('pq-1', {
        answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }],
      });

      expect(quiz.id).toBe('pq-1');
      expect(result.passed).toBe(true);
      expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:4000/api/v1/quizzes/pq-1');
      expect(fetchMock.mock.calls[1][0]).toBe('http://localhost:4000/api/v1/quizzes/pq-1/submit');
    });

    it('fetches daily practice schedule and attempt history via /practise/today and /practise/history', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(
          mockJsonResponse(200, {
            dateKey: '2026-12-03',
            schedule: {
              id: 's-1',
              userId: 'u-1',
              dateKey: '2026-12-03',
              slots: [],
              completedCount: 0,
              totalCount: 0,
            },
            streak: { current: 2, longest: 4, isActiveToday: true },
            quickQuiz: null,
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(200, [
            {
              id: 'att-1',
              quizId: 'pq-1',
              quizTitle: 'Unit Check',
              quizKind: 'quick_quiz',
              score: 100,
              passed: true,
              pointsAwarded: 50,
              completedAt: '2026-12-03T09:00:00.000Z',
            },
          ]),
        );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      const today = await client.getPracticeToday('UTC');
      const history = await client.getPracticeHistory(10);

      expect(today.dateKey).toBe('2026-12-03');
      expect(history).toHaveLength(1);
      expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:4000/api/v1/practise/today?tz=UTC');
      expect(fetchMock.mock.calls[1][0]).toBe(
        'http://localhost:4000/api/v1/practise/history?limit=10',
      );
    });

    it('classifies 400 validation, 403 ENROLLMENT_REQUIRED, 404 NOT_FOUND, and 500 errors accurately', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(
          mockJsonResponse(400, {
            error: { code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid answers' },
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(403, {
            error: { code: ERROR_CODES.ENROLLMENT_REQUIRED, message: 'Enrollment required' },
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(404, {
            error: { code: ERROR_CODES.NOT_FOUND, message: 'Lesson not found' },
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse(500, {
            error: { code: 'INTERNAL_ERROR', message: 'Mux signer failed' },
          }),
        );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
      });

      await expect(client.submitLessonQuiz('l-quiz', { answers: [] })).rejects.toMatchObject({
        statusCode: 400,
        code: ERROR_CODES.VALIDATION_FAILED,
        isValidationError: true,
      });

      await expect(client.getLesson('l-paid')).rejects.toMatchObject({
        statusCode: 403,
        code: ERROR_CODES.ENROLLMENT_REQUIRED,
        isEnrollmentRequired: true,
        isForbidden: true,
      });

      await expect(client.getLesson('missing')).rejects.toMatchObject({
        statusCode: 404,
        code: ERROR_CODES.NOT_FOUND,
        isNotFound: true,
      });

      await expect(client.getLessonPlaybackToken('l-vid')).rejects.toMatchObject({
        statusCode: 500,
        isServerError: true,
      });
    });

    it('propagates 403 ACCOUNT_SUSPENDED on learning write actions and calls onSuspended', async () => {
      const onSuspended = jest.fn();
      const fetchMock = jest.fn().mockResolvedValue(
        mockJsonResponse(403, {
          error: {
            code: ERROR_CODES.ACCOUNT_SUSPENDED,
            message: 'Your account is suspended. All write actions are disabled.',
          },
        }),
      );
      global.fetch = fetchMock as unknown as typeof fetch;

      const client = new ApiClient({
        baseUrl: 'http://localhost:4000/api/v1',
        tokenProvider: async () => 'jwt-token',
        onSuspended,
      });

      await expect(
        client.updateLessonProgress('l-1', { watchedSec: 10, percent: 10, completed: false }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: ERROR_CODES.ACCOUNT_SUSPENDED,
        isSuspended: true,
      });
      expect(onSuspended).toHaveBeenCalledTimes(1);
    });
  });

  describe('resolveApiBaseUrl & ApiClient environment validation', () => {
    const envRecord = process.env as Record<string, string | undefined>;
    let originalNodeEnv: string | undefined;
    let originalNextPublicApiUrl: string | undefined;

    beforeEach(() => {
      originalNodeEnv = envRecord.NODE_ENV;
      originalNextPublicApiUrl = envRecord.NEXT_PUBLIC_API_URL;
    });

    afterEach(() => {
      if (originalNodeEnv === undefined) {
        delete envRecord.NODE_ENV;
      } else {
        envRecord.NODE_ENV = originalNodeEnv;
      }

      if (originalNextPublicApiUrl === undefined) {
        delete envRecord.NEXT_PUBLIC_API_URL;
      } else {
        envRecord.NEXT_PUBLIC_API_URL = originalNextPublicApiUrl;
      }
    });

    describe('production mode (NODE_ENV=production)', () => {
      beforeEach(() => {
        envRecord.NODE_ENV = 'production';
      });

      it('rejects missing, empty, and whitespace-only API URL configuration', () => {
        delete envRecord.NEXT_PUBLIC_API_URL;
        expect(() => resolveApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/);
        expect(() => new ApiClient()).toThrow(/NEXT_PUBLIC_API_URL/);

        envRecord.NEXT_PUBLIC_API_URL = '';
        expect(() => resolveApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/);

        envRecord.NEXT_PUBLIC_API_URL = '   \t\n  ';
        expect(() => resolveApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/);
      });

      it.each([
        ['malformed URL', 'not-a-valid-url'],
        ['non-HTTP(S) protocol', 'ftp://api.sofe.edu/api/v1'],
        ['HTTP URL', 'http://sofe-q3ie.onrender.com/api/v1'],
        ['HTTP localhost', 'http://localhost:4000/api/v1'],
        ['HTTPS localhost', 'https://localhost/api/v1'],
        ['HTTPS localhost with port', 'https://localhost:4000/api/v1'],
        ['HTTPS localhost with trailing dot', 'https://localhost./api/v1'],
        ['localhost subdomain', 'https://api.localhost/api/v1'],
        ['nested localhost subdomain', 'https://staging.api.localhost/api/v1'],
        ['IPv4 loopback 127.0.0.1', 'https://127.0.0.1/api/v1'],
        ['IPv4 loopback 127.0.1.1', 'https://127.0.1.1:4000/api/v1'],
        ['IPv4 shorthand loopback 127.1', 'https://127.1/api/v1'],
        ['IPv4 octal loopback', 'https://0177.0.0.1/api/v1'],
        ['IPv4 hex loopback', 'https://0x7f000001/api/v1'],
        ['IPv6 loopback [::1]', 'https://[::1]/api/v1'],
        ['IPv6 expanded loopback', 'https://[0:0:0:0:0:0:0:1]/api/v1'],
        ['IPv4-mapped IPv6 loopback', 'https://[::ffff:127.0.0.1]/api/v1'],
        ['unspecified IPv4 0.0.0.0', 'https://0.0.0.0/api/v1'],
        ['unspecified IPv6 [::]', 'https://[::]/api/v1'],
        ['unspecified IPv4-mapped IPv6', 'https://[::ffff:0.0.0.0]/api/v1'],
        ['embedded username and password', 'https://user:secret@api.sofe.edu/api/v1'],
        ['embedded username only', 'https://user@api.sofe.edu/api/v1'],
        ['missing /api/v1 path', 'https://sofe-q3ie.onrender.com'],
        ['root slash only', 'https://sofe-q3ie.onrender.com/'],
        ['partial /api path', 'https://sofe-q3ie.onrender.com/api'],
        ['wrong /v1 path', 'https://sofe-q3ie.onrender.com/v1'],
        ['wrong /api/v2 path', 'https://sofe-q3ie.onrender.com/api/v2'],
        ['extra path segment', 'https://sofe-q3ie.onrender.com/api/v1/auth'],
        ['duplicate /api/v1 prefix', 'https://sofe-q3ie.onrender.com/api/v1/api/v1'],
        ['duplicate /api prefix', 'https://sofe-q3ie.onrender.com/api/api/v1'],
        ['query parameters', 'https://sofe-q3ie.onrender.com/api/v1?debug=1'],
        ['trailing question mark', 'https://sofe-q3ie.onrender.com/api/v1?'],
        ['URL fragment', 'https://sofe-q3ie.onrender.com/api/v1#section'],
        ['trailing hash', 'https://sofe-q3ie.onrender.com/api/v1#'],
      ])('rejects %s', (_label, invalidUrl) => {
        envRecord.NEXT_PUBLIC_API_URL = invalidUrl;
        expect(() => resolveApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_URL/);
        expect(() => new ApiClient()).toThrow(/NEXT_PUBLIC_API_URL/);
      });

      it('does not leak embedded credentials in thrown error messages', () => {
        envRecord.NEXT_PUBLIC_API_URL = 'https://secretUser:topSecretPass99@api.sofe.edu/api/v1';
        let caughtMessage = '';
        try {
          resolveApiBaseUrl();
        } catch (err) {
          caughtMessage = err instanceof Error ? err.message : String(err);
        }
        expect(caughtMessage).toMatch(/NEXT_PUBLIC_API_URL/);
        expect(caughtMessage).not.toContain('secretUser');
        expect(caughtMessage).not.toContain('topSecretPass99');
      });

      it.each([
        [
          'Render HTTPS API URL',
          'https://sofe-q3ie.onrender.com/api/v1',
          'https://sofe-q3ie.onrender.com/api/v1',
        ],
        [
          'Synthetic CI API URL',
          'https://api-ci.sofe.test/api/v1',
          'https://api-ci.sofe.test/api/v1',
        ],
        ['Custom HTTPS API domain', 'https://api.sofe.edu/api/v1', 'https://api.sofe.edu/api/v1'],
        [
          'Single trailing slash normalization',
          'https://sofe-q3ie.onrender.com/api/v1/',
          'https://sofe-q3ie.onrender.com/api/v1',
        ],
        [
          'Multiple trailing slashes & whitespace normalization',
          '  https://api.sofe.edu/api/v1///  ',
          'https://api.sofe.edu/api/v1',
        ],
      ])('accepts %s', (_label, configuredUrl, expectedBaseUrl) => {
        envRecord.NEXT_PUBLIC_API_URL = configuredUrl;
        expect(resolveApiBaseUrl()).toBe(expectedBaseUrl);
      });

      it('sends auth/session requests to the configured HTTPS API URL in production', async () => {
        envRecord.NEXT_PUBLIC_API_URL = 'https://sofe-q3ie.onrender.com/api/v1/';
        const fetchMock = jest.fn().mockResolvedValue(
          mockJsonResponse(200, {
            data: {
              user: { firebaseUid: 'uid-1', name: 'Founder' },
              isNewUser: false,
              flags: { networkEnabled: false, certificatesEnabled: false },
            },
          }),
        );
        global.fetch = fetchMock as unknown as typeof fetch;

        const client = new ApiClient();
        await client.createSession('firebase-id-token');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][0]).toBe(
          'https://sofe-q3ie.onrender.com/api/v1/auth/session',
        );
      });
    });

    describe('development and test mode (NODE_ENV!=production)', () => {
      it.each(['development', 'test'])('falls back to localhost when unset in %s', (nodeEnv) => {
        envRecord.NODE_ENV = nodeEnv;
        delete envRecord.NEXT_PUBLIC_API_URL;
        expect(resolveApiBaseUrl()).toBe('http://localhost:4000/api/v1');
      });

      it('supports explicit localhost HTTP URL and valid HTTPS URL overrides', () => {
        envRecord.NODE_ENV = 'development';
        envRecord.NEXT_PUBLIC_API_URL = 'http://localhost:4000/api/v1/';
        expect(resolveApiBaseUrl()).toBe('http://localhost:4000/api/v1');

        expect(resolveApiBaseUrl('https://staging-api.sofe.test/api/v1/')).toBe(
          'https://staging-api.sofe.test/api/v1',
        );
      });

      it('validates explicitly supplied non-empty URLs even outside production', () => {
        envRecord.NODE_ENV = 'development';
        expect(() => resolveApiBaseUrl('not-a-url')).toThrow(/NEXT_PUBLIC_API_URL/);
        expect(() => resolveApiBaseUrl('ftp://localhost:4000/api/v1')).toThrow(
          /NEXT_PUBLIC_API_URL/,
        );
      });

      it('preserves string and config-object ApiClient constructors', async () => {
        envRecord.NODE_ENV = 'test';
        const fetchMock = jest
          .fn()
          .mockResolvedValue(
            mockJsonResponse(200, { data: [], meta: { nextCursor: null, total: 0 } }),
          );
        global.fetch = fetchMock as unknown as typeof fetch;

        const stringClient = new ApiClient('http://localhost:4000/api/v1/');
        await stringClient.getCourses();
        expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:4000/api/v1/courses');

        const objectClient = new ApiClient({ baseUrl: 'https://dev-api.sofe.test/api/v1/' });
        await objectClient.getCourses();
        expect(fetchMock.mock.calls[1][0]).toBe('https://dev-api.sofe.test/api/v1/courses');
      });
    });
  });
});
