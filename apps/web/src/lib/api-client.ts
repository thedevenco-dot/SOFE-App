/**
 * SOFE Web API Client
 * Connects apps/web to the NestJS API (apps/api)
 */

import {
  ERROR_CODES,
  USER_STATUSES,
  type CreateVisionBoardItemDto,
  type EnrollmentSource,
  type EnrollmentStatus,
  type LessonProgressStatus,
  type LessonProgressUpdate,
  type LessonStatus,
  type LessonType,
  type MuxAssetStatus,
  type NotificationItemDto,
  type PatchMeInput,
  type PlaybackTokenResponseDto,
  type PracticeSlotDto,
  type PracticeTodayResponse,
  type PublicQuizDto,
  type PublicQuizOption,
  type PublicQuizQuestion,
  type QuestionType,
  type QuizAnswerSubmission,
  type QuizAttemptResultDto,
  type QuizKind,
  type ResourceKind,
  type SubmitQuizAttemptInput,
  type UpdateVisionBoardItemDto,
  type UserStatsResponseDto,
  type UserStatus,
} from '@sofe/shared';

export type AuthMode = 'public' | 'required' | 'optional';

export type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

export interface ApiEnvelope<T> {
  data: T;
  meta?: {
    total?: number;
    nextCursor?: string | null;
  };
}

export interface BackendUser {
  id?: string;
  _id?: string;
  firebaseUid: string;
  name: string;
  email?: string;
  phone?: string;
  username?: string;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  location?: string;
  status?: UserStatus | string;
  isVerifiedFounder?: boolean;
  onboardingCompletedAt?: string;
  timezone?: string;
  interests?: string[];
  goals?: string[];
  manifestationWord?: string;
  quote?: {
    text: string;
    author?: string;
    source: 'library' | 'custom';
    quoteId?: string;
  };
  counters?: { posts: number; followers: number; following: number };
  streak?: { current: number; longest: number; lastActiveDateKey?: string };
  pointsBalance?: number;
  settings?: {
    notifications?: {
      streakReminder?: boolean;
      newContent?: boolean;
      social?: boolean;
      marketing?: boolean;
    };
    reminderTime?: string;
    profileVisibility?: string;
  };
  planPreferences?: {
    enabledTaskKeys?: string[];
  };
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SessionFlags {
  networkEnabled: boolean;
  certificatesEnabled: boolean;
}

export interface SessionResponseData {
  user: BackendUser;
  isNewUser: boolean;
  flags: SessionFlags;
}

export interface LogoutResponseData {
  success: boolean;
}

export interface ApiErrorPayload {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export class ApiClientError extends Error {
  readonly isApiClientError = true;
  readonly statusCode: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiClientError';
    Object.setPrototypeOf(this, ApiClientError.prototype);
    this.statusCode = payload.statusCode;
    this.code = payload.code;
    this.details = payload.details;
  }

  get isUnauthenticated(): boolean {
    return this.statusCode === 401 || this.code === ERROR_CODES.UNAUTHENTICATED;
  }

  get isForbidden(): boolean {
    return this.statusCode === 403 || this.code === ERROR_CODES.FORBIDDEN;
  }

  get isSuspended(): boolean {
    return this.code === ERROR_CODES.ACCOUNT_SUSPENDED;
  }

  get isValidationError(): boolean {
    return this.statusCode === 400 || this.code === ERROR_CODES.VALIDATION_FAILED;
  }

  get isEnrollmentRequired(): boolean {
    return this.code === ERROR_CODES.ENROLLMENT_REQUIRED;
  }

  get isNotFound(): boolean {
    return this.statusCode === 404 || this.code === ERROR_CODES.NOT_FOUND;
  }

  get isServerError(): boolean {
    return this.statusCode >= 500;
  }

  get isNetworkError(): boolean {
    return this.statusCode === 0 || this.code === 'NETWORK_ERROR';
  }
}

export function isApiClientError(err: unknown): err is ApiClientError {
  return (
    err instanceof ApiClientError ||
    Boolean(
      err &&
      typeof err === 'object' &&
      'isApiClientError' in err &&
      (err as { isApiClientError?: unknown }).isApiClientError === true,
    )
  );
}

export interface ApiCategory {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  order?: number;
  iconUrl?: string;
  courseCount?: number;
}

export interface ApiTopic {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  order?: number;
  isTab?: boolean;
  description?: string;
}

export interface ApiInstructor {
  id?: string;
  _id?: string;
  name: string;
  title?: string;
  bio?: string;
  avatarUrl?: string;
  links?: string[] | { twitter?: string; linkedin?: string; website?: string };
}

export interface ApiLessonOutline {
  id: string;
  _id?: string;
  title: string;
  type: LessonType;
  durationSec?: number;
  order: number;
  isFreePreview?: boolean;
  isRequired?: boolean;
}

export interface ApiModuleOutline {
  id: string;
  _id?: string;
  title: string;
  order: number;
  lessons: ApiLessonOutline[];
}

export interface ApiCourse {
  id: string;
  _id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  descriptionHtml?: string;
  descriptionJson?: Record<string, unknown>;
  thumbnailUrl: string;
  previewMuxPlaybackId?: string;
  categoryId?: ApiCategory | string;
  tags?: string[];
  level: 'beginner' | 'intermediate' | 'advanced';
  language?: string;
  status: 'draft' | 'published' | 'archived';
  priceInr: number;
  compareAtPriceInr?: number;
  redeemableWithPoints?: boolean;
  instructorIds?: Array<ApiInstructor | string>;
  instructors?: ApiInstructor[];
  modules?: ApiModuleOutline[];
  stats?: {
    enrolledCount?: number;
    ratingAvg?: number;
    ratingCount?: number;
    lessonCount?: number;
    durationSec?: number;
  };
  publishedAt?: string;
  createdAt?: string;
}

export interface ApiArticle {
  id: string;
  _id?: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyHtml: string;
  bodyJson?: Record<string, unknown>;
  coverUrl: string;
  coverAlt?: string;
  readTimeMin?: number;
  featured?: boolean;
  status?: 'draft' | 'scheduled' | 'published' | 'archived';
  publishedAt?: string;
  primaryTopicId?: ApiTopic | string;
  topicIds?: Array<ApiTopic | string>;
  authorId?:
    | { id?: string; _id?: string; name: string; title?: string; bio?: string; avatarUrl?: string }
    | string;
  tags?: string[];
  stats?: { views?: number; bookmarks?: number };
}

export interface BookSummaryJson {
  coreHypothesis?: string;
  keyTakeaways?: string[];
  [key: string]: unknown;
}

export interface ApiBook {
  id: string;
  _id?: string;
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  descriptionHtml?: string;
  descriptionJson?: Record<string, unknown>;
  summaryJson?: BookSummaryJson;
  format: 'pdf' | 'summary';
  fileUrl?: string;
  isFree?: boolean;
  priceInr?: number;
  publishedAt?: string;
  categoryId?: ApiCategory | string;
  tags?: string[];
}

export interface ApiVideo {
  id: string;
  _id?: string;
  slug: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  isFree?: boolean;
  publishedAt?: string;
}

export interface ApiSearchResults {
  courses?: ApiCourse[];
  articles?: ApiArticle[];
  books?: ApiBook[];
  videos?: ApiVideo[];
}

export type DailyPlanTaskKey =
  'watch_lesson' | 'complete_quiz' | 'read_article' | 'work_project' | 'reflect';

export interface ApiDailyPlanItem {
  id: string;
  key: DailyPlanTaskKey | string;
  label: string;
  done: boolean;
  doneAt?: string | null;
  refId?: string | null;
}

export interface ApiDailyPlan {
  id: string;
  userId: string;
  dateKey: string;
  items: ApiDailyPlanItem[];
  completedCount: number;
}

export interface ApiVisionBoardItem {
  id: string;
  userId: string;
  imageUrl: string;
  caption: string;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiQuoteItem {
  id: string;
  text: string;
  author?: string;
  tags?: string[];
}

export interface ApiWordItem {
  id: string;
  word: string;
  meaning?: string;
}

export interface ApiHomeDashboardResponse {
  greeting: string;
  user: {
    id: string;
    name: string;
    avatarUrl?: string;
    cohortLabel?: string;
  };
  streak: {
    currentStreakDays: number;
    points: number;
  };
  quote: ApiQuoteItem;
  word: ApiWordItem;
  visionBoard: ApiVisionBoardItem[];
  todayPlan: ApiDailyPlan;
  continueLearning: {
    courseId: string;
    courseTitle?: string;
    lessonId: string;
    lessonTitle: string;
    moduleTitle?: string;
    percent: number;
    durationSec?: number;
    thumbnailUrl?: string;
  } | null;
  spotlightArticle: {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    coverUrl: string;
    readTimeMin: number;
    topicName?: string;
  } | null;
}

export interface ApiEnrollment {
  _id?: string;
  id?: string;
  userId?: string;
  courseId: ApiCourse | string;
  source?: EnrollmentSource | string;
  orderId?: string;
  redemptionId?: string;
  status: EnrollmentStatus | string;
  progress: {
    completedLessonCount: number;
    percent: number;
    lastLessonId?:
      | {
          _id?: string;
          id?: string;
          title: string;
          order?: number;
          type?: LessonType | string;
          durationSec?: number;
        }
      | string;
    lastAccessedAt?: string;
  };
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiCurriculumLesson {
  id: string;
  title: string;
  type: LessonType;
  durationSec: number;
  order: number;
  isFreePreview: boolean;
  isRequired: boolean;
  status: LessonProgressStatus | 'not_started';
  watchedSec: number;
  percent: number;
  completedAt?: string;
}

export interface ApiCurriculumModule {
  id: string;
  title: string;
  order: number;
  lessons: ApiCurriculumLesson[];
}

export interface ApiCourseCurriculum {
  courseId: string;
  courseTitle: string;
  modules: ApiCurriculumModule[];
}

export interface ApiCourseResourceItem {
  lessonId: string;
  lessonTitle: string;
  title: string;
  url: string;
  kind: ResourceKind;
}

export interface ApiCourseResourcesResponse {
  courseId: string;
  resources: ApiCourseResourceItem[];
}

export interface ApiLessonResourceEntry {
  title: string;
  url: string;
  kind: ResourceKind;
}

export interface ApiPublishedLesson {
  _id: string;
  id?: string;
  courseId: string;
  moduleId: string;
  order: number;
  title: string;
  type: LessonType;
  isFreePreview: boolean;
  isRequired: boolean;
  status: LessonStatus;
  durationSec?: number;
  video?: {
    mux?: {
      assetId?: string;
      playbackId?: string;
      status?: MuxAssetStatus;
    };
  };
  reading?: {
    bodyJson?: Record<string, unknown>;
    bodyHtml?: string;
  };
  quiz?: {
    quizId?: string;
  };
  resource?: {
    resources?: ApiLessonResourceEntry[];
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiLessonProgress {
  _id?: string;
  id?: string;
  userId: string;
  courseId: string;
  lessonId: string;
  status: LessonProgressStatus;
  watchedSec: number;
  percent: number;
  quizScore?: number;
  completedAt?: string;
  lastEventAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ApiPublicQuizOption = PublicQuizOption;
export type ApiPublicQuizQuestion = PublicQuizQuestion;
export type ApiPublicQuiz = PublicQuizDto;
export type ApiQuizAnswerSubmission = QuizAnswerSubmission;
export type ApiPlaybackTokenResponse = PlaybackTokenResponseDto;

export interface ApiLessonDetailResponse {
  lesson: ApiPublishedLesson;
  progress: ApiLessonProgress | null;
  quiz?: ApiPublicQuiz;
}

export interface ApiEnrollmentProgressSummary {
  completedLessonCount: number;
  percent: number;
  lastLessonId?: string;
  lastAccessedAt?: string;
}

export interface ApiLessonProgressUpdateResponse {
  progress: ApiLessonProgress;
  enrollmentProgress: ApiEnrollmentProgressSummary | null;
  courseCompleted: boolean;
}

export interface ApiSubmitLessonQuizInput {
  answers: QuizAnswerSubmission[];
  quizId?: string;
}

export interface ApiLessonQuizQuestionResult {
  questionId: string;
  questionText: string;
  type: QuestionType;
  selectedOptionIds: string[];
  isCorrect: boolean;
  explanation?: string;
  correctOptionIds?: string[];
}

export interface ApiLessonQuizSubmissionResponse {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  score: number;
  passed: boolean;
  passingScorePercent: number;
  pointsAwarded: number;
  totalQuestions: number;
  correctQuestions: number;
  questionsResult: ApiLessonQuizQuestionResult[];
  completedAt: string;
  progress: ApiLessonProgress;
  enrollmentProgress: ApiEnrollmentProgressSummary | null;
  courseCompleted: boolean;
}

export interface ApiContinueLearningData {
  courseId: string;
  lesson:
    | ApiPublishedLesson
    | {
        _id?: string;
        id?: string;
        title: string;
        type?: LessonType | string;
        durationSec?: number;
        order?: number;
      };
  progress:
    | ApiLessonProgress
    | {
        status?: string;
        watchedSec?: number;
        percent?: number;
        completedAt?: string;
      }
    | null;
}

export type {
  LessonProgressUpdate,
  LessonProgressStatus,
  LessonStatus,
  LessonType,
  MuxAssetStatus,
  PlaybackTokenResponseDto,
  PracticeSlotDto,
  PracticeTodayResponse,
  PublicQuizDto,
  PublicQuizOption,
  PublicQuizQuestion,
  QuestionType,
  QuizAnswerSubmission,
  QuizAttemptResultDto,
  QuizKind,
  ResourceKind,
  SubmitQuizAttemptInput,
};

export type ApiNotificationItem = NotificationItemDto;

export type ApiPracticeSlot = PracticeSlotDto;
export type ApiPracticeTodayResponse = PracticeTodayResponse;

export interface ApiPracticeAttemptHistoryItem {
  id: string;
  quizId?: string;
  quizTitle: string;
  quizKind: string;
  score: number;
  passed: boolean;
  pointsAwarded: number;
  completedAt: string;
}

export interface ApiNotificationsMeta {
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export type { UserStatsResponseDto, CreateVisionBoardItemDto, UpdateVisionBoardItemDto };

export interface CourseQuery {
  category?: string;
  level?: string;
  price?: 'free' | 'paid';
  q?: string;
  limit?: number;
  cursor?: string;
}

export interface ArticleQuery {
  topic?: string;
  q?: string;
  limit?: number;
  cursor?: string;
}

export interface BookQuery {
  category?: string;
  format?: string;
  price?: 'free' | 'paid';
  q?: string;
  limit?: number;
  cursor?: string;
}

export interface ApiRequestOptions extends RequestInit {
  /**
   * Controls whether a Firebase Bearer token is attached:
   * - 'public': no token attached (default)
   * - 'optional': attaches token if available, proceeds anonymously otherwise
   * - 'required': attaches token and retries once with forceRefresh on 401; fails with 401 if no token exists
   */
  authMode?: AuthMode;
  /**
   * Deduplicate identical in-flight GET requests (default: true for GET).
   */
  dedupe?: boolean;
}

export interface ApiClientConfig {
  baseUrl?: string;
  tokenProvider?: TokenProvider;
  onSuspended?: (error: ApiClientError) => void;
  onUnauthorized?: (error: ApiClientError) => void;
}

const DEFAULT_API_URL = 'http://localhost:4000/api/v1';
const REQUIRED_API_BASE_PATH = '/api/v1';

function isDisallowedProductionHost(hostname: string): boolean {
  const normalized = hostname.replace(/\.+$/, '').toLowerCase();

  if (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized === 'localhost.localdomain'
  ) {
    return true;
  }

  // IPv4 loopback (127.0.0.0/8) and unspecified (0.0.0.0/8) after WHATWG URL normalization
  if (normalized.startsWith('127.') || normalized.startsWith('0.')) {
    return true;
  }

  // IPv6 loopback (::1), unspecified (::), and IPv4-mapped loopback/unspecified forms
  if (
    normalized === '[::1]' ||
    normalized === '[::]' ||
    normalized === '[::ffff:0:0]' ||
    /^\[::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}\]$/.test(normalized)
  ) {
    return true;
  }

  return false;
}

/**
 * Resolves and validates the SOFE backend API base URL.
 *
 * Uses literal `process.env.NEXT_PUBLIC_API_URL` and `process.env.NODE_ENV`
 * accesses so Next.js statically inlines them during `next build`.
 * Production builds fail fast on missing, local, insecure, or malformed config
 * instead of falling back to localhost.
 */
export function resolveApiBaseUrl(explicitBaseUrl?: string): string {
  const rawEnvUrl = process.env.NEXT_PUBLIC_API_URL;
  const isProduction = process.env.NODE_ENV === 'production';

  const rawCandidate = explicitBaseUrl !== undefined ? explicitBaseUrl : rawEnvUrl;
  const candidate = typeof rawCandidate === 'string' ? rawCandidate.trim() : '';

  if (!candidate) {
    if (isProduction) {
      throw new Error(
        '[ApiClient] Missing required NEXT_PUBLIC_API_URL for production build. Configure NEXT_PUBLIC_API_URL to an HTTPS backend URL ending with /api/v1.',
      );
    }
    return DEFAULT_API_URL;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: must be a valid URL (for example https://api.example.com/api/v1).',
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL protocol: only http:// and https:// are supported.',
    );
  }

  if (!isProduction) {
    return candidate.replace(/\/+$/, '');
  }

  if (parsed.username || parsed.password) {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: embedded credentials are not allowed in production.',
    );
  }

  if (parsed.search || parsed.hash || candidate.includes('?') || candidate.includes('#')) {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: query parameters and URL fragments are not allowed in production.',
    );
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: production builds require an https:// URL.',
    );
  }

  if (isDisallowedProductionHost(parsed.hostname)) {
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: localhost, loopback, and unspecified addresses are not allowed in production.',
    );
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  if (normalizedPath !== REQUIRED_API_BASE_PATH) {
    if (normalizedPath.includes(`${REQUIRED_API_BASE_PATH}${REQUIRED_API_BASE_PATH}`)) {
      throw new Error(
        '[ApiClient] Invalid NEXT_PUBLIC_API_URL: duplicate /api/v1 prefix detected. Provide the base URL ending once with /api/v1.',
      );
    }
    throw new Error(
      '[ApiClient] Invalid NEXT_PUBLIC_API_URL: production API URL path must be /api/v1.',
    );
  }

  return `${parsed.origin}${REQUIRED_API_BASE_PATH}`;
}

export class ApiClient {
  private readonly baseUrl: string;
  private tokenProvider: TokenProvider | null = null;
  private onSuspended?: (error: ApiClientError) => void;
  private onUnauthorized?: (error: ApiClientError) => void;
  private readonly inFlightGets = new Map<string, Promise<unknown>>();

  constructor(config?: string | ApiClientConfig) {
    const resolvedBaseUrl = typeof config === 'string' ? config : config?.baseUrl;
    this.baseUrl = resolveApiBaseUrl(resolvedBaseUrl);

    if (typeof config === 'object' && config !== null) {
      this.tokenProvider = config.tokenProvider || null;
      this.onSuspended = config.onSuspended;
      this.onUnauthorized = config.onUnauthorized;
    }
  }

  setTokenProvider(provider: TokenProvider | null): void {
    this.tokenProvider = provider;
  }

  setEventHandlers(handlers: {
    onSuspended?: (error: ApiClientError) => void;
    onUnauthorized?: (error: ApiClientError) => void;
  }): void {
    this.onSuspended = handlers.onSuspended;
    this.onUnauthorized = handlers.onUnauthorized;
  }

  clearInFlightCache(): void {
    this.inFlightGets.clear();
  }

  async request<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    const authMode: AuthMode = options.authMode || 'public';
    const shouldDedupe = options.dedupe ?? method === 'GET';
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

    if (shouldDedupe) {
      const dedupeKey = `${method}:${authMode}:${normalizedEndpoint}`;
      const existing = this.inFlightGets.get(dedupeKey);
      if (existing) {
        return existing as Promise<T>;
      }

      const promise = this.executeWithAuthRetry<T>(normalizedEndpoint, options, authMode).finally(
        () => {
          this.inFlightGets.delete(dedupeKey);
        },
      );
      this.inFlightGets.set(dedupeKey, promise);
      return promise;
    }

    return this.executeWithAuthRetry<T>(normalizedEndpoint, options, authMode);
  }

  private async executeWithAuthRetry<T>(
    normalizedEndpoint: string,
    options: ApiRequestOptions,
    authMode: AuthMode,
  ): Promise<T> {
    const { authMode: _authMode, dedupe: _dedupe, headers: customHeaders, ...fetchInit } = options;

    const explicitAuthHeader = this.getExplicitAuthorizationHeader(customHeaders);
    let bearerToken: string | null = null;

    if (!explicitAuthHeader && (authMode === 'required' || authMode === 'optional')) {
      bearerToken = this.tokenProvider ? await this.tokenProvider(false) : null;
      if (authMode === 'required' && !bearerToken) {
        const unauthError = new ApiClientError({
          statusCode: 401,
          code: ERROR_CODES.UNAUTHENTICATED,
          message: 'Authentication token is required. Please sign in.',
        });
        this.onUnauthorized?.(unauthError);
        throw unauthError;
      }
    }

    try {
      return await this.performFetch<T>(normalizedEndpoint, fetchInit, customHeaders, bearerToken);
    } catch (err) {
      if (!isApiClientError(err)) {
        throw err;
      }

      // Retry a 401 once after forcing a fresh Firebase ID token
      const canRetryAuth =
        err.statusCode === 401 &&
        !explicitAuthHeader &&
        (authMode === 'required' || (authMode === 'optional' && bearerToken !== null)) &&
        this.tokenProvider !== null;

      if (canRetryAuth) {
        const refreshedToken = await this.tokenProvider!(true);
        if (refreshedToken) {
          try {
            return await this.performFetch<T>(
              normalizedEndpoint,
              fetchInit,
              customHeaders,
              refreshedToken,
            );
          } catch (retryErr) {
            if (isApiClientError(retryErr)) {
              this.notifyErrorHooks(retryErr, authMode);
            }
            throw retryErr;
          }
        }
      }

      this.notifyErrorHooks(err, authMode);
      throw err;
    }
  }

  private notifyErrorHooks(err: ApiClientError, authMode: AuthMode): void {
    if (err.isSuspended) {
      this.onSuspended?.(err);
    } else if (err.statusCode === 401 && authMode === 'required') {
      this.onUnauthorized?.(err);
    }
  }

  private getExplicitAuthorizationHeader(headers?: HeadersInit): string | null {
    if (!headers) return null;
    if (headers instanceof Headers) {
      return headers.get('Authorization') || headers.get('authorization');
    }
    if (Array.isArray(headers)) {
      const pair = headers.find(([key]) => key.toLowerCase() === 'authorization');
      return pair ? pair[1] : null;
    }
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'authorization' && value) {
        return value;
      }
    }
    return null;
  }

  private async performFetch<T>(
    normalizedEndpoint: string,
    fetchInit: RequestInit,
    customHeaders: HeadersInit | undefined,
    bearerToken: string | null,
  ): Promise<T> {
    const url = `${this.baseUrl}${normalizedEndpoint}`;

    const headers = new Headers(customHeaders);
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    if (fetchInit.body && typeof fetchInit.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (bearerToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${bearerToken}`);
    }

    let res: Response;
    try {
      res = await fetch(url, {
        ...fetchInit,
        headers,
      });
    } catch (err) {
      throw new ApiClientError({
        statusCode: 0,
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Network error or backend unreachable',
      });
    }

    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      // response without JSON body
    }

    if (!res.ok) {
      const rawObj = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>;
      const errorData = (
        rawObj['error'] && typeof rawObj['error'] === 'object' ? rawObj['error'] : rawObj
      ) as Record<string, unknown>;

      const fallbackCode =
        res.status === 400
          ? ERROR_CODES.VALIDATION_FAILED
          : res.status === 401
            ? ERROR_CODES.UNAUTHENTICATED
            : res.status === 403
              ? ERROR_CODES.FORBIDDEN
              : res.status === 404
                ? ERROR_CODES.NOT_FOUND
                : `HTTP_${res.status}`;

      throw new ApiClientError({
        statusCode: res.status,
        code: (errorData['code'] as string) || fallbackCode,
        message:
          (errorData['message'] as string) ||
          (rawObj['message'] as string) ||
          `API request failed with status ${res.status}`,
        details: (errorData['details'] || rawObj['details']) as Record<string, unknown> | undefined,
      });
    }

    return json as T;
  }

  // ==========================================
  // PUBLIC CONTENT ENDPOINTS
  // ==========================================

  async getCourses(
    params?: CourseQuery,
  ): Promise<{ data: ApiCourse[]; meta: { nextCursor: string | null; total: number } }> {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.level) qs.set('level', params.level);
    if (params?.price) qs.set('price', params.price);
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.cursor) qs.set('cursor', params.cursor);

    const endpoint = `/courses${qs.toString() ? `?${qs.toString()}` : ''}`;
    return this.request<{ data: ApiCourse[]; meta: { nextCursor: string | null; total: number } }>(
      endpoint,
      { authMode: 'public', next: { revalidate: 60 } } as ApiRequestOptions,
    );
  }

  async getCourseCategories(): Promise<{ data: ApiCategory[] }> {
    return this.request<{ data: ApiCategory[] }>('/courses/categories', {
      authMode: 'public',
      next: { revalidate: 300 },
    } as ApiRequestOptions);
  }

  async getCourseBySlug(slug: string): Promise<{ data: ApiCourse }> {
    return this.request<{ data: ApiCourse }>(`/courses/${encodeURIComponent(slug)}`, {
      authMode: 'public',
      next: { revalidate: 60 },
    } as ApiRequestOptions);
  }

  async getArticles(
    params?: ArticleQuery,
  ): Promise<{ data: ApiArticle[]; meta: { nextCursor: string | null; total: number } }> {
    const qs = new URLSearchParams();
    if (params?.topic) qs.set('topic', params.topic);
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.cursor) qs.set('cursor', params.cursor);

    const endpoint = `/articles${qs.toString() ? `?${qs.toString()}` : ''}`;
    return this.request<{ data: ApiArticle[]; meta: { nextCursor: string | null; total: number } }>(
      endpoint,
      { authMode: 'public', next: { revalidate: 60 } } as ApiRequestOptions,
    );
  }

  async getArticleBySlug(slug: string): Promise<{ data: ApiArticle }> {
    return this.request<{ data: ApiArticle }>(`/articles/${encodeURIComponent(slug)}`, {
      authMode: 'public',
      next: { revalidate: 60 },
    } as ApiRequestOptions);
  }

  async getTopics(isTabOnly = false): Promise<{ data: ApiTopic[] }> {
    const endpoint = isTabOnly ? '/topics?isTab=true' : '/topics';
    return this.request<{ data: ApiTopic[] }>(endpoint, {
      authMode: 'public',
      next: { revalidate: 300 },
    } as ApiRequestOptions);
  }

  async getBooks(
    params?: BookQuery,
  ): Promise<{ data: ApiBook[]; meta: { nextCursor: string | null; total: number } }> {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.format) qs.set('format', params.format);
    if (params?.price) qs.set('price', params.price);
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.cursor) qs.set('cursor', params.cursor);

    const endpoint = `/books${qs.toString() ? `?${qs.toString()}` : ''}`;
    return this.request<{ data: ApiBook[]; meta: { nextCursor: string | null; total: number } }>(
      endpoint,
      { authMode: 'public', next: { revalidate: 60 } } as ApiRequestOptions,
    );
  }

  async getBookBySlug(slug: string): Promise<{ data: ApiBook }> {
    return this.request<{ data: ApiBook }>(`/books/${encodeURIComponent(slug)}`, {
      authMode: 'public',
      next: { revalidate: 60 },
    } as ApiRequestOptions);
  }

  async search(
    q: string,
    type: 'all' | 'course' | 'article' | 'book' | 'video' = 'all',
  ): Promise<{ data: ApiSearchResults; meta: { total: number } }> {
    const qs = new URLSearchParams({ q });
    if (type !== 'all') {
      qs.set('type', type);
    }
    return this.request<{ data: ApiSearchResults; meta: { total: number } }>(
      `/search?${qs.toString()}`,
      { authMode: 'public' },
    );
  }

  // ==========================================
  // AUTH & AUTHENTICATED USER ENDPOINTS
  // ==========================================

  async createSession(idToken: string): Promise<ApiEnvelope<SessionResponseData>> {
    return this.request<ApiEnvelope<SessionResponseData>>('/auth/session', {
      method: 'POST',
      authMode: 'public',
      dedupe: false,
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ token: idToken, idToken }),
    });
  }

  async logout(pushToken?: string): Promise<ApiEnvelope<LogoutResponseData>> {
    return this.request<ApiEnvelope<LogoutResponseData>>('/auth/logout', {
      method: 'POST',
      authMode: 'required',
      dedupe: false,
      body: pushToken ? JSON.stringify({ pushToken }) : undefined,
    });
  }

  async getMe(): Promise<ApiEnvelope<BackendUser>> {
    return this.request<ApiEnvelope<BackendUser>>('/me', {
      authMode: 'required',
    });
  }

  async updateMe(input: PatchMeInput): Promise<ApiEnvelope<BackendUser>> {
    return this.request<ApiEnvelope<BackendUser>>('/me', {
      method: 'PATCH',
      authMode: 'required',
      dedupe: false,
      body: JSON.stringify(input),
    });
  }

  async getMyStats(): Promise<UserStatsResponseDto> {
    return this.request<UserStatsResponseDto>('/me/stats', {
      authMode: 'required',
    });
  }

  // ==========================================
  // HOME, DAILY PLAN, VISION BOARD & QUOTES/WORDS
  // ==========================================

  async getHomeDashboard(tz?: string): Promise<ApiEnvelope<ApiHomeDashboardResponse>> {
    const qs = new URLSearchParams();
    if (tz) qs.set('tz', tz);
    return this.request<ApiEnvelope<ApiHomeDashboardResponse>>(
      `/home${qs.toString() ? `?${qs.toString()}` : ''}`,
      { authMode: 'required' },
    );
  }

  async getDailyPlan(params?: {
    tz?: string;
    dateKey?: string;
  }): Promise<ApiEnvelope<ApiDailyPlan>> {
    const qs = new URLSearchParams();
    if (params?.tz) qs.set('tz', params.tz);
    if (params?.dateKey) qs.set('dateKey', params.dateKey);
    return this.request<ApiEnvelope<ApiDailyPlan>>(
      `/home/plan${qs.toString() ? `?${qs.toString()}` : ''}`,
      { authMode: 'required' },
    );
  }

  async toggleDailyPlanTask(
    taskId: string,
    done: boolean,
    dateKey?: string,
  ): Promise<ApiEnvelope<ApiDailyPlan>> {
    const qs = new URLSearchParams();
    if (dateKey) qs.set('dateKey', dateKey);
    return this.request<ApiEnvelope<ApiDailyPlan>>(
      `/home/plan/tasks/${encodeURIComponent(taskId)}${qs.toString() ? `?${qs.toString()}` : ''}`,
      {
        method: 'PATCH',
        authMode: 'required',
        dedupe: false,
        body: JSON.stringify({ done }),
      },
    );
  }

  async getVisionBoard(): Promise<ApiEnvelope<ApiVisionBoardItem[]>> {
    return this.request<ApiEnvelope<ApiVisionBoardItem[]>>('/home/vision-board', {
      authMode: 'required',
    });
  }

  async createVisionBoardItem(
    input: CreateVisionBoardItemDto,
  ): Promise<ApiEnvelope<ApiVisionBoardItem>> {
    return this.request<ApiEnvelope<ApiVisionBoardItem>>('/home/vision-board', {
      method: 'POST',
      authMode: 'required',
      dedupe: false,
      body: JSON.stringify(input),
    });
  }

  async updateVisionBoardItem(
    id: string,
    input: UpdateVisionBoardItemDto,
  ): Promise<ApiEnvelope<ApiVisionBoardItem>> {
    return this.request<ApiEnvelope<ApiVisionBoardItem>>(
      `/home/vision-board/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        authMode: 'required',
        dedupe: false,
        body: JSON.stringify(input),
      },
    );
  }

  async reorderVisionBoardItems(itemIds: string[]): Promise<ApiEnvelope<ApiVisionBoardItem[]>> {
    return this.request<ApiEnvelope<ApiVisionBoardItem[]>>('/home/vision-board/reorder', {
      method: 'PUT',
      authMode: 'required',
      dedupe: false,
      body: JSON.stringify({ itemIds }),
    });
  }

  async deleteVisionBoardItem(id: string): Promise<ApiEnvelope<{ success: boolean }>> {
    return this.request<ApiEnvelope<{ success: boolean }>>(
      `/home/vision-board/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        authMode: 'required',
        dedupe: false,
      },
    );
  }

  async getQuotes(): Promise<ApiEnvelope<ApiQuoteItem[]>> {
    return this.request<ApiEnvelope<ApiQuoteItem[]>>('/home/quotes', {
      authMode: 'required',
    });
  }

  async getWords(): Promise<ApiEnvelope<ApiWordItem[]>> {
    return this.request<ApiEnvelope<ApiWordItem[]>>('/home/words', {
      authMode: 'required',
    });
  }

  // ==========================================
  // LEARNING, ENROLLMENTS, LESSONS & QUIZZES
  // ==========================================

  async getEnrollments(): Promise<ApiEnvelope<ApiEnrollment[]>> {
    return this.request<ApiEnvelope<ApiEnrollment[]>>('/enrollments', {
      authMode: 'required',
    });
  }

  async enrollCourse(courseIdOrSlug: string): Promise<ApiEnvelope<ApiEnrollment>> {
    return this.request<ApiEnvelope<ApiEnrollment>>(
      `/courses/${encodeURIComponent(courseIdOrSlug)}/enroll`,
      {
        method: 'POST',
        authMode: 'required',
        dedupe: false,
      },
    );
  }

  async getCourseCurriculum(courseIdOrSlug: string): Promise<ApiEnvelope<ApiCourseCurriculum>> {
    return this.request<ApiEnvelope<ApiCourseCurriculum>>(
      `/courses/${encodeURIComponent(courseIdOrSlug)}/curriculum`,
      { authMode: 'required' },
    );
  }

  async getCourseResources(
    courseIdOrSlug: string,
  ): Promise<ApiEnvelope<ApiCourseResourcesResponse>> {
    return this.request<ApiEnvelope<ApiCourseResourcesResponse>>(
      `/courses/${encodeURIComponent(courseIdOrSlug)}/resources`,
      { authMode: 'required' },
    );
  }

  async getContinueLearning(
    courseId?: string,
  ): Promise<ApiEnvelope<ApiContinueLearningData | null>> {
    const qs = new URLSearchParams();
    if (courseId) qs.set('courseId', courseId);
    return this.request<ApiEnvelope<ApiContinueLearningData | null>>(
      `/courses/continue${qs.toString() ? `?${qs.toString()}` : ''}`,
      { authMode: 'required' },
    );
  }

  async getLesson(lessonId: string): Promise<ApiEnvelope<ApiLessonDetailResponse>> {
    return this.request<ApiEnvelope<ApiLessonDetailResponse>>(
      `/lessons/${encodeURIComponent(lessonId)}`,
      { authMode: 'required' },
    );
  }

  async getLessonPlaybackToken(lessonId: string): Promise<ApiEnvelope<PlaybackTokenResponseDto>> {
    return this.request<ApiEnvelope<PlaybackTokenResponseDto>>(
      `/lessons/${encodeURIComponent(lessonId)}/playback-token`,
      {
        method: 'POST',
        authMode: 'required',
        dedupe: false,
      },
    );
  }

  async updateLessonProgress(
    lessonId: string,
    body: LessonProgressUpdate,
  ): Promise<ApiEnvelope<ApiLessonProgressUpdateResponse>> {
    return this.request<ApiEnvelope<ApiLessonProgressUpdateResponse>>(
      `/lessons/${encodeURIComponent(lessonId)}/progress`,
      {
        method: 'POST',
        authMode: 'required',
        dedupe: false,
        body: JSON.stringify(body),
      },
    );
  }

  /**
   * Evaluates quiz answers server-side for the lesson's bound quiz.
   * Client-computed scores are intentionally excluded from the contract.
   */
  async submitLessonQuiz(
    lessonId: string,
    body: ApiSubmitLessonQuizInput,
    tz?: string,
  ): Promise<ApiEnvelope<ApiLessonQuizSubmissionResponse>> {
    const qs = new URLSearchParams();
    if (tz) qs.set('tz', tz);
    return this.request<ApiEnvelope<ApiLessonQuizSubmissionResponse>>(
      `/lessons/${encodeURIComponent(lessonId)}/quiz/submit${qs.toString() ? `?${qs.toString()}` : ''}`,
      {
        method: 'POST',
        authMode: 'required',
        dedupe: false,
        body: JSON.stringify(body),
      },
    );
  }

  /**
   * Retrieves a standalone practice quiz (quick_quiz / topic_drill).
   * Note: Lesson-bound quizzes are rejected by the backend on this route (403 ENROLLMENT_REQUIRED)
   * and must be retrieved via getLesson(lessonId) instead.
   */
  async getQuiz(quizId: string): Promise<ApiPublicQuiz> {
    return this.request<ApiPublicQuiz>(`/quizzes/${encodeURIComponent(quizId)}`, {
      authMode: 'required',
    });
  }

  /**
   * Submits answers for a standalone practice quiz (quick_quiz / topic_drill).
   * Note: Lesson-bound quizzes are rejected by the backend on this route (403 ENROLLMENT_REQUIRED)
   * and must be submitted via submitLessonQuiz(lessonId, body) instead.
   */
  async submitQuiz(
    quizId: string,
    body: SubmitQuizAttemptInput,
    tz?: string,
  ): Promise<QuizAttemptResultDto> {
    const qs = new URLSearchParams();
    if (tz) qs.set('tz', tz);
    return this.request<QuizAttemptResultDto>(
      `/quizzes/${encodeURIComponent(quizId)}/submit${qs.toString() ? `?${qs.toString()}` : ''}`,
      {
        method: 'POST',
        authMode: 'required',
        dedupe: false,
        body: JSON.stringify(body),
      },
    );
  }

  /**
   * Retrieves today's practice schedule, streak state, and featured Quick Quiz.
   */
  async getPracticeToday(tz?: string): Promise<ApiPracticeTodayResponse> {
    const qs = new URLSearchParams();
    if (tz) qs.set('tz', tz);
    return this.request<ApiPracticeTodayResponse>(
      `/practise/today${qs.toString() ? `?${qs.toString()}` : ''}`,
      { authMode: 'required' },
    );
  }

  /**
   * Retrieves authenticated learner's recent standalone practice quiz attempts.
   */
  async getPracticeHistory(limit = 20): Promise<ApiPracticeAttemptHistoryItem[]> {
    const qs = new URLSearchParams({ limit: String(limit) });
    return this.request<ApiPracticeAttemptHistoryItem[]>(`/practise/history?${qs.toString()}`, {
      authMode: 'required',
    });
  }

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  async getNotifications(params?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }): Promise<{ data: ApiNotificationItem[]; meta: ApiNotificationsMeta }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    // Only send unreadOnly when true; backend z.coerce.boolean treats "false" string as true
    if (params?.unreadOnly === true) qs.set('unreadOnly', 'true');
    return this.request<{ data: ApiNotificationItem[]; meta: ApiNotificationsMeta }>(
      `/notifications${qs.toString() ? `?${qs.toString()}` : ''}`,
      { authMode: 'required' },
    );
  }

  async getUnreadNotificationCount(): Promise<ApiEnvelope<{ count: number }>> {
    return this.request<ApiEnvelope<{ count: number }>>('/notifications/unread-count', {
      authMode: 'required',
    });
  }

  async markNotificationsRead(input: {
    ids?: string[];
    all?: boolean;
  }): Promise<{ success: boolean; count: number }> {
    return this.request<{ success: boolean; count: number }>('/notifications/read', {
      method: 'POST',
      authMode: 'required',
      dedupe: false,
      body: JSON.stringify(input),
    });
  }
}

export function isSuspendedUser(user: BackendUser | null | undefined): boolean {
  return user?.status === USER_STATUSES.SUSPENDED;
}

export const apiClient = new ApiClient();
