/**
 * SOFE Web API Client
 * Connects apps/web to the NestJS API (apps/api)
 */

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
  status?: string;
  timezone?: string;
  interests?: string[];
  goals?: string[];
  counters?: { posts: number; followers: number; following: number };
  streak?: { current: number; longest: number };
  pointsBalance?: number;
  settings?: Record<string, unknown>;
  planPreferences?: Record<string, unknown>;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SessionResponseData {
  user: BackendUser;
  isNewUser: boolean;
  flags: {
    networkEnabled: boolean;
    certificatesEnabled: boolean;
  };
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

export interface ApiInstructor {
  id?: string;
  _id?: string;
  name: string;
  title: string;
  bio?: string;
  avatarUrl?: string;
  links?: { twitter?: string; linkedin?: string; website?: string };
}

export interface ApiLessonOutline {
  id: string;
  _id?: string;
  title: string;
  type: 'video' | 'quiz' | 'reading';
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
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  status: 'draft' | 'published' | 'archived';
  thumbnailUrl?: string;
  priceInr?: number;
  pricing?: { isFree?: boolean; priceInr?: number };
  stats?: {
    enrolledCount?: number;
    rating?: number;
    reviewCount?: number;
    lessonCount?: number;
    totalDurationSec?: number;
  };
  categoryId?: ApiCategory | string;
  instructors?: ApiInstructor[];
  modules?: ApiModuleOutline[];
  tags?: string[];
  createdAt?: string;
}

export interface ApiArticle {
  id: string;
  _id?: string;
  title: string;
  slug: string;
  excerpt?: string;
  body?: string;
  coverUrl?: string;
  readTimeMin?: number;
  featured?: boolean;
  publishedAt?: string;
  primaryTopicId?: { id: string; name: string; slug: string; description?: string } | string;
  authorId?:
    { id: string; name: string; title?: string; bio?: string; avatarUrl?: string } | string;
  tags?: string[];
  stats?: { views?: number; bookmarks?: number; shares?: number };
}

export interface ApiBook {
  id: string;
  _id?: string;
  title: string;
  slug: string;
  author: string;
  coverUrl?: string;
  summary?: string;
  description?: string;
  readTimeMin?: number;
  pageCount?: number;
  format?: 'summary' | 'full' | 'audio';
  isFree?: boolean;
  publishedAt?: string;
  categoryId?: ApiCategory | string;
  tags?: string[];
}

export interface ApiSearchResults {
  courses?: ApiCourse[];
  articles?: ApiArticle[];
  books?: ApiBook[];
  videos?: Array<{
    id: string;
    title: string;
    slug: string;
    description?: string;
    durationSec?: number;
  }>;
}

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

const DEFAULT_API_URL = 'http://localhost:4000/api/v1';

export class ApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl || process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).replace(
      /\/$/,
      '',
    );
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (options.body && typeof options.body === 'string') {
      headers['Content-Type'] = 'application/json';
    }

    try {
      const res = await fetch(url, {
        ...options,
        headers,
      });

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

        throw new ApiClientError({
          statusCode: res.status,
          code: (errorData['code'] as string) || `HTTP_${res.status}`,
          message:
            (errorData['message'] as string) ||
            (rawObj['message'] as string) ||
            `API request failed with status ${res.status}`,
          details: (errorData['details'] || rawObj['details']) as
            Record<string, unknown> | undefined,
        });
      }

      return json as T;
    } catch (err) {
      if (err instanceof ApiClientError) {
        throw err;
      }
      throw new ApiClientError({
        statusCode: 0,
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Network error or backend unreachable',
      });
    }
  }

  // Courses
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
      { next: { revalidate: 60 } } as RequestInit,
    );
  }

  async getCourseCategories(): Promise<{ data: ApiCategory[] }> {
    return this.request<{ data: ApiCategory[] }>('/courses/categories', {
      next: { revalidate: 300 },
    } as RequestInit);
  }

  async getCourseBySlug(slug: string): Promise<{ data: ApiCourse }> {
    return this.request<{ data: ApiCourse }>(`/courses/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    } as RequestInit);
  }

  // Articles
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
      { next: { revalidate: 60 } } as RequestInit,
    );
  }

  async getArticleBySlug(slug: string): Promise<{ data: ApiArticle }> {
    return this.request<{ data: ApiArticle }>(`/articles/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    } as RequestInit);
  }

  // Books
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
      { next: { revalidate: 60 } } as RequestInit,
    );
  }

  // Search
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
    );
  }

  // Auth Session
  async createSession(idToken: string): Promise<ApiEnvelope<SessionResponseData>> {
    return this.request<ApiEnvelope<SessionResponseData>>('/auth/session', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ token: idToken, idToken }),
    });
  }
}

export const apiClient = new ApiClient();
