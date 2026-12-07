import { Types } from 'mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ContentService, encodeCursor, decodeCursor } from './content.service';

describe('ContentService (Public Content Engine - T2.9)', () => {
  let service: ContentService;

  const validCourseId = new Types.ObjectId().toHexString();
  const validCategoryId = new Types.ObjectId().toHexString();
  const validLessonId = new Types.ObjectId().toHexString();
  const validArticleId = new Types.ObjectId().toHexString();
  const validTopicId = new Types.ObjectId().toHexString();
  const validAuthorId = new Types.ObjectId().toHexString();
  const validBookId = new Types.ObjectId().toHexString();
  const validVideoId = new Types.ObjectId().toHexString();
  const validInstructorId = new Types.ObjectId().toHexString();

  const populatedInstructor = {
    _id: validInstructorId,
    name: 'Ananya Rao',
    title: 'Managing Partner',
    bio: 'Built two fintech startups.',
    avatarUrl: 'https://example.com/ananya.jpg',
    links: ['https://example.com'],
  };

  const mockCourse = {
    _id: validCourseId,
    title: 'Founders Bootcamp: 0 to 1',
    slug: 'founders-bootcamp-0-to-1',
    subtitle: 'Step by step guide',
    status: 'published',
    level: 'beginner',
    priceInr: 0,
    categoryId: new Types.ObjectId(validCategoryId),
    instructorIds: [populatedInstructor],
    modules: [
      {
        id: 'mod-1',
        title: 'Module 1: Ideation',
        order: 1,
        lessonIds: [new Types.ObjectId(validLessonId)],
      },
    ],
    toObject: jest.fn().mockReturnValue({
      _id: validCourseId,
      title: 'Founders Bootcamp: 0 to 1',
      slug: 'founders-bootcamp-0-to-1',
      status: 'published',
      priceInr: 0,
      instructorIds: [populatedInstructor],
    }),
  };

  const mockCategory = {
    _id: validCategoryId,
    name: 'Fundraising',
    slug: 'fundraising',
    order: 1,
    toObject: jest.fn().mockReturnValue({
      _id: validCategoryId,
      name: 'Fundraising',
      slug: 'fundraising',
    }),
  };

  const mockLesson = {
    _id: validLessonId,
    title: 'Welcome to Founders Bootcamp',
    type: 'video',
    durationSec: 360,
    order: 1,
    isFreePreview: true,
    isRequired: true,
    status: 'published',
  };

  const mockArticle = {
    _id: validArticleId,
    title: 'SAFE Notes Explained for Indian Founders',
    slug: 'safe-notes-explained',
    excerpt: 'Everything you need to know about iSAFEs.',
    status: 'published',
    featured: true,
    publishedAt: new Date('2026-10-15T10:00:00.000Z'),
    primaryTopicId: new Types.ObjectId(validTopicId),
    authorId: new Types.ObjectId(validAuthorId),
    stats: { views: 100 },
    toObject: jest.fn().mockReturnValue({
      _id: validArticleId,
      title: 'SAFE Notes Explained for Indian Founders',
      slug: 'safe-notes-explained',
      status: 'published',
    }),
  };

  const mockTopic = {
    _id: validTopicId,
    name: 'Fundraising',
    slug: 'fundraising',
    isTab: true,
    order: 1,
    toObject: jest.fn().mockReturnValue({
      _id: validTopicId,
      name: 'Fundraising',
      slug: 'fundraising',
    }),
  };

  const mockAuthor = {
    _id: validAuthorId,
    name: 'Naveen Jain',
    title: 'Managing Partner',
    toObject: jest.fn().mockReturnValue({
      _id: validAuthorId,
      name: 'Naveen Jain',
      title: 'Managing Partner',
    }),
  };

  const mockBook = {
    _id: validBookId,
    title: 'Zero to One',
    slug: 'zero-to-one',
    author: 'Peter Thiel',
    format: 'summary',
    isFree: true,
    status: 'published',
    publishedAt: new Date('2026-10-15T10:00:00.000Z'),
    toObject: jest.fn().mockReturnValue({
      _id: validBookId,
      title: 'Zero to One',
      slug: 'zero-to-one',
      status: 'published',
    }),
  };

  const mockVideo = {
    _id: validVideoId,
    title: 'Pitching Your Startup',
    slug: 'pitching-your-startup',
    durationSec: 600,
    isFree: true,
    status: 'published',
    publishedAt: new Date('2026-10-15T10:00:00.000Z'),
    mux: { playbackId: 'pb-123' },
    toObject: jest.fn().mockReturnValue({
      _id: validVideoId,
      title: 'Pitching Your Startup',
      slug: 'pitching-your-startup',
      status: 'published',
    }),
  };

  const createMockModel = () => {
    const fn = jest.fn() as unknown as Record<string, jest.Mock>;
    fn.find = jest.fn();
    fn.findById = jest.fn();
    fn.findOne = jest.fn();
    fn.countDocuments = jest.fn();
    fn.updateOne = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });
    return fn;
  };

  let courseModelMock: ReturnType<typeof createMockModel>;
  let categoryModelMock: ReturnType<typeof createMockModel>;
  let lessonModelMock: ReturnType<typeof createMockModel>;
  let articleModelMock: ReturnType<typeof createMockModel>;
  let topicModelMock: ReturnType<typeof createMockModel>;
  let authorModelMock: ReturnType<typeof createMockModel>;
  let bookModelMock: ReturnType<typeof createMockModel>;
  let videoModelMock: ReturnType<typeof createMockModel>;
  let bookmarkModelMock: ReturnType<typeof createMockModel>;
  let topicFollowModelMock: ReturnType<typeof createMockModel>;

  beforeEach(() => {
    courseModelMock = createMockModel();
    categoryModelMock = createMockModel();
    lessonModelMock = createMockModel();
    articleModelMock = createMockModel();
    topicModelMock = createMockModel();
    authorModelMock = createMockModel();
    bookModelMock = createMockModel();
    videoModelMock = createMockModel();
    bookmarkModelMock = createMockModel();
    topicFollowModelMock = createMockModel();

    service = new ContentService(
      courseModelMock as never,
      categoryModelMock as never,
      lessonModelMock as never,
      articleModelMock as never,
      topicModelMock as never,
      authorModelMock as never,
      bookModelMock as never,
      videoModelMock as never,
      bookmarkModelMock as never,
      topicFollowModelMock as never,
    );
  });

  describe('Cursor Pagination Helpers', () => {
    it('should encode and decode cursor payload accurately', () => {
      const doc = { _id: validCourseId, createdAt: '2026-10-20T10:00:00.000Z' };
      const cursor = encodeCursor(doc);
      expect(typeof cursor).toBe('string');

      const decoded = decodeCursor(cursor);
      expect(decoded).not.toBeNull();
      expect(decoded?.id).toBe(validCourseId);
      expect(decoded?.createdAt.toISOString()).toBe(
        new Date('2026-10-20T10:00:00.000Z').toISOString(),
      );
    });
  });

  describe('Courses & Categories', () => {
    it('should list only published courses with filters and cursor pagination', async () => {
      const execMock = jest.fn().mockResolvedValue([mockCourse]);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      const populate2 = jest.fn().mockReturnValue({ sort: sortMock });
      const populate1 = jest.fn().mockReturnValue({ populate: populate2 });

      courseModelMock.find.mockReturnValue({ populate: populate1 });
      courseModelMock.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(1) });

      const res = await service.listCourses({
        limit: 10,
        level: 'beginner',
        price: 'free',
        q: 'Bootcamp',
      });

      expect(res.data).toHaveLength(1);
      expect(res.meta.total).toBe(1);
      expect(courseModelMock.find).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'published',
          level: 'beginner',
        }),
      );
    });

    it('should get course categories sorted', async () => {
      categoryModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([mockCategory]),
        }),
      });

      const categories = await service.getCourseCategories();
      expect(categories).toHaveLength(1);
      expect(categories[0].name).toBe('Fundraising');
    });

    it('should return published course detail and sanitized curriculum outline', async () => {
      const populateInstructors = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockCourse),
      });
      const populateCat = jest.fn().mockReturnValue({
        populate: populateInstructors,
      });
      courseModelMock.findOne.mockReturnValue({
        populate: populateCat,
      });

      lessonModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([mockLesson]),
          }),
        }),
      });

      const res = await service.getCourseBySlug('founders-bootcamp-0-to-1');
      expect(res.id).toBe(validCourseId);
      expect(res.modules).toHaveLength(1);
      const mod = (res.modules as { lessons: unknown[] }[])[0];
      expect(mod.lessons).toHaveLength(1);
    });

    it('should throw NotFoundException if course does not exist or is not published', async () => {
      courseModelMock.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(null),
          }),
        }),
      });

      await expect(service.getCourseBySlug('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('Catalog Contract Fixes (Phase 1.1)', () => {
    const setupCourseListMocks = (items: unknown[]) => {
      const execMock = jest.fn().mockResolvedValue(items);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      const populateInstructors = jest.fn().mockReturnValue({ sort: sortMock });
      const populateCategory = jest.fn().mockReturnValue({ populate: populateInstructors });

      courseModelMock.find.mockReturnValue({ populate: populateCategory });
      courseModelMock.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(items.length),
      });
      return { populateCategory, populateInstructors };
    };

    const setupArticleListMocks = (items: unknown[]) => {
      const execMock = jest.fn().mockResolvedValue(items);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      const pop3 = jest.fn().mockReturnValue({ sort: sortMock });
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });

      articleModelMock.find.mockReturnValue({ populate: pop1 });
      articleModelMock.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(items.length),
      });
    };

    const setupBookListMocks = (items: unknown[]) => {
      const execMock = jest.fn().mockResolvedValue(items);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      const pop1 = jest.fn().mockReturnValue({ sort: sortMock });

      bookModelMock.find.mockReturnValue({ populate: pop1 });
      bookModelMock.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(items.length),
      });
    };

    it('1. course list populates instructorIds and returns populated instructors', async () => {
      const { populateCategory, populateInstructors } = setupCourseListMocks([mockCourse]);

      const res = await service.listCourses({ limit: 10 });

      expect(populateCategory).toHaveBeenCalledWith('categoryId', 'name slug iconUrl');
      expect(populateInstructors).toHaveBeenCalledWith('instructorIds', 'name title avatarUrl');
      expect(res.data).toHaveLength(1);
      expect(res.data[0].instructorIds).toEqual([populatedInstructor]);
    });

    it('2. course detail populates instructorIds and returns correct instructor data', async () => {
      const populateInstructors = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockCourse),
      });
      const populateCategory = jest.fn().mockReturnValue({
        populate: populateInstructors,
      });
      courseModelMock.findOne.mockReturnValue({ populate: populateCategory });
      lessonModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([mockLesson]),
          }),
        }),
      });

      const res = await service.getCourseBySlug('founders-bootcamp-0-to-1');

      expect(populateCategory).toHaveBeenCalledWith('categoryId', 'name slug iconUrl');
      expect(populateInstructors).toHaveBeenCalledWith(
        'instructorIds',
        'name title bio avatarUrl links',
      );
      expect(res.instructorIds).toEqual([populatedInstructor]);
    });

    it('3. free course filter queries root priceInr === 0 without pricing subdocument', async () => {
      setupCourseListMocks([mockCourse]);

      const res = await service.listCourses({ limit: 10, price: 'free' });

      const queryFilter = courseModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      expect(queryFilter).toEqual({
        status: 'published',
        priceInr: 0,
      });
      expect(queryFilter['pricing.isFree']).toBeUndefined();
      expect(queryFilter['pricing.priceInr']).toBeUndefined();
      expect(queryFilter.$or).toBeUndefined();
      expect(res.data[0].priceInr).toBe(0);
    });

    it('4. paid course filter queries root priceInr > 0 without pricing subdocument', async () => {
      const paidCourse = {
        ...mockCourse,
        priceInr: 2999,
        toObject: jest.fn().mockReturnValue({
          _id: validCourseId,
          title: 'Paid Growth Track',
          slug: 'paid-growth-track',
          status: 'published',
          priceInr: 2999,
          instructorIds: [populatedInstructor],
        }),
      };
      setupCourseListMocks([paidCourse]);

      const res = await service.listCourses({ limit: 10, price: 'paid' });

      const queryFilter = courseModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      expect(queryFilter).toEqual({
        status: 'published',
        priceInr: { $gt: 0 },
      });
      expect(queryFilter['pricing.isFree']).toBeUndefined();
      expect(queryFilter['pricing.priceInr']).toBeUndefined();
      expect(res.data[0].priceInr).toBe(2999);
    });

    it('5. search and cursor filters work together in listCourses, listArticles, and listBooks', async () => {
      const cursor = encodeCursor({ _id: validCourseId, createdAt: '2026-10-20T10:00:00.000Z' });

      setupCourseListMocks([mockCourse]);
      await service.listCourses({ limit: 10, q: 'Bootcamp', cursor });
      const courseFilter = courseModelMock.find.mock.calls[0][0] as {
        status: string;
        $and?: Array<{ $or: unknown[] }>;
        $or?: unknown;
      };
      expect(courseFilter.status).toBe('published');
      expect(courseFilter.$or).toBeUndefined();
      expect(courseFilter.$and).toHaveLength(2);
      expect(courseFilter.$and?.[0].$or).toHaveLength(3);
      expect(courseFilter.$and?.[1].$or).toHaveLength(2);

      setupArticleListMocks([mockArticle]);
      await service.listArticles({ limit: 10, q: 'SAFE', cursor });
      const articleFilter = articleModelMock.find.mock.calls[0][0] as {
        status: string;
        $and?: Array<{ $or: unknown[] }>;
        $or?: unknown;
      };
      expect(articleFilter.status).toBe('published');
      expect(articleFilter.$or).toBeUndefined();
      expect(articleFilter.$and).toHaveLength(2);

      setupBookListMocks([mockBook]);
      await service.listBooks({ limit: 10, q: 'Thiel', cursor });
      const bookFilter = bookModelMock.find.mock.calls[0][0] as {
        status: string;
        $and?: Array<{ $or: unknown[] }>;
        $or?: unknown;
      };
      expect(bookFilter.status).toBe('published');
      expect(bookFilter.$or).toBeUndefined();
      expect(bookFilter.$and).toHaveLength(2);
    });

    it('6. topic and search filters work together without overwriting in listArticles', async () => {
      setupArticleListMocks([mockArticle]);

      await service.listArticles({ limit: 10, topic: validTopicId, q: 'SAFE' });

      const queryFilter = articleModelMock.find.mock.calls[0][0] as {
        status: string;
        $and?: Array<{ $or: Array<Record<string, unknown>> }>;
        $or?: unknown;
      };
      expect(queryFilter.status).toBe('published');
      expect(queryFilter.$or).toBeUndefined();
      expect(queryFilter.$and).toHaveLength(2);
      expect(queryFilter.$and?.[0].$or).toEqual([
        { primaryTopicId: new Types.ObjectId(validTopicId) },
        { topicIds: new Types.ObjectId(validTopicId) },
      ]);
      expect(Object.keys(queryFilter.$and?.[1].$or[0] || {})).toEqual(['title']);
    });

    it('7. multiple filters across courses, articles, and books do not overwrite one another', async () => {
      const cursor = encodeCursor({ _id: validCourseId, createdAt: '2026-10-20T10:00:00.000Z' });

      setupCourseListMocks([mockCourse]);
      await service.listCourses({
        limit: 10,
        category: validCategoryId,
        level: 'intermediate',
        price: 'paid',
        q: 'scaling',
        cursor,
      });
      const courseFilter = courseModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      expect(courseFilter.status).toBe('published');
      expect(courseFilter.categoryId).toEqual(new Types.ObjectId(validCategoryId));
      expect(courseFilter.level).toBe('intermediate');
      expect(courseFilter.priceInr).toEqual({ $gt: 0 });
      expect(courseFilter.$and as unknown[]).toHaveLength(2);

      setupArticleListMocks([mockArticle]);
      await service.listArticles({ limit: 10, topic: validTopicId, q: 'SAFE', cursor });
      const articleFilter = articleModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      expect(articleFilter.status).toBe('published');
      expect(articleFilter.$and as unknown[]).toHaveLength(3);

      setupBookListMocks([mockBook]);
      await service.listBooks({
        limit: 10,
        category: validCategoryId,
        format: 'summary',
        price: 'free',
        q: 'Thiel',
        cursor,
      });
      const bookFilter = bookModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      expect(bookFilter.status).toBe('published');
      expect(bookFilter.categoryId).toEqual(new Types.ObjectId(validCategoryId));
      expect(bookFilter.format).toBe('summary');
      expect(bookFilter.isFree).toBe(true);
      expect(bookFilter.$and as unknown[]).toHaveLength(2);
    });

    it('8. existing behaviour without optional filters remains unchanged', async () => {
      setupCourseListMocks([mockCourse]);
      await service.listCourses({});
      expect(courseModelMock.find).toHaveBeenCalledWith({ status: 'published' });

      setupArticleListMocks([mockArticle]);
      await service.listArticles({});
      expect(articleModelMock.find).toHaveBeenCalledWith({ status: 'published' });

      setupBookListMocks([mockBook]);
      await service.listBooks({});
      expect(bookModelMock.find).toHaveBeenCalledWith({ status: 'published' });
    });

    it('9. meta.total uses active filters & search $or while excluding cursor bounds across all catalog endpoints', async () => {
      const cursor = encodeCursor({
        _id: new Types.ObjectId(),
        createdAt: new Date('2026-11-01T00:00:00.000Z'),
      });

      setupCourseListMocks([mockCourse]);
      await service.listCourses({
        limit: 5,
        category: validCategoryId,
        level: 'beginner',
        price: 'free',
        q: 'seed',
        cursor,
      });
      const courseFindFilter = courseModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      const courseCountFilter = courseModelMock.countDocuments.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      expect(courseFindFilter.$and as unknown[]).toHaveLength(2);
      expect(courseCountFilter.status).toBe('published');
      expect(courseCountFilter.categoryId).toEqual(new Types.ObjectId(validCategoryId));
      expect(courseCountFilter.level).toBe('beginner');
      expect(courseCountFilter.priceInr).toBe(0);
      expect(courseCountFilter.$and).toBeUndefined();
      expect(Array.isArray(courseCountFilter.$or)).toBe(true);

      setupArticleListMocks([mockArticle]);
      await service.listArticles({ limit: 5, topic: validTopicId, q: 'SAFE', cursor });
      const articleFindFilter = articleModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      const articleCountFilter = articleModelMock.countDocuments.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      expect(articleFindFilter.$and as unknown[]).toHaveLength(3);
      expect(articleCountFilter.status).toBe('published');
      expect(articleCountFilter.$and as unknown[]).toHaveLength(2);

      setupBookListMocks([mockBook]);
      await service.listBooks({
        limit: 5,
        category: validCategoryId,
        format: 'summary',
        price: 'paid',
        q: 'Thiel',
        cursor,
      });
      const bookFindFilter = bookModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      const bookCountFilter = bookModelMock.countDocuments.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      expect(bookFindFilter.$and as unknown[]).toHaveLength(2);
      expect(bookCountFilter).toMatchObject({
        status: 'published',
        categoryId: new Types.ObjectId(validCategoryId),
        format: 'summary',
        isFree: false,
      });
      expect(bookCountFilter.$and).toBeUndefined();
      expect(Array.isArray(bookCountFilter.$or)).toBe(true);

      videoModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([mockVideo]) }),
          }),
        }),
      });
      videoModelMock.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(4) });
      const videoRes = await service.listVideos({
        limit: 5,
        topic: validTopicId,
        price: 'free',
        q: 'pitch',
        cursor,
      });
      const videoFindFilter = videoModelMock.find.mock.calls[0][0] as Record<string, unknown>;
      const videoCountFilter = videoModelMock.countDocuments.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      expect(videoFindFilter.$and as unknown[]).toHaveLength(2);
      expect(videoCountFilter).toMatchObject({
        status: 'published',
        topicIds: { $in: [new Types.ObjectId(validTopicId)] },
        isFree: true,
      });
      expect(videoCountFilter.$and).toBeUndefined();
      expect(Array.isArray(videoCountFilter.$or)).toBe(true);
      expect(videoRes.meta.total).toBe(4);
    });
  });

  describe('Articles, Topics & Authors', () => {
    it('should list only published articles and populate topics and author', async () => {
      const execMock = jest.fn().mockResolvedValue([mockArticle]);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      const pop3 = jest.fn().mockReturnValue({ sort: sortMock });
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });

      articleModelMock.find.mockReturnValue({ populate: pop1 });
      articleModelMock.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(1) });

      const res = await service.listArticles({ limit: 10, topic: validTopicId });
      expect(res.data).toHaveLength(1);
      expect(res.meta.total).toBe(1);
      expect(articleModelMock.find).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'published' }),
      );
    });

    it('should return Startup World feed (featured, recent, topics tabs)', async () => {
      const setupFindChain = (items: unknown[]) => ({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                exec: jest.fn().mockResolvedValue(items),
              }),
            }),
          }),
        }),
      });

      articleModelMock.find
        .mockReturnValueOnce(setupFindChain([mockArticle]))
        .mockReturnValueOnce(setupFindChain([mockArticle]));

      topicModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([mockTopic]),
        }),
      });

      const feed = await service.getArticlesFeed();
      expect(feed.featured).toHaveLength(1);
      expect(feed.recent).toHaveLength(1);
      expect(feed.topics).toHaveLength(1);
    });

    it('should get published article by slug and increment view count', async () => {
      const pop3 = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockArticle),
      });
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });
      articleModelMock.findOne.mockReturnValue({ populate: pop1 });

      const res = await service.getArticleBySlug('safe-notes-explained');
      expect(res.id).toBe(validArticleId);
      expect(articleModelMock.updateOne).toHaveBeenCalledWith(
        { _id: mockArticle._id },
        { $inc: { 'stats.views': 1 } },
      );
    });

    it('should list topics and support isTabOnly filter', async () => {
      topicModelMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([mockTopic]),
        }),
      });

      const tabs = await service.listTopics(true);
      expect(tabs).toHaveLength(1);
      expect(topicModelMock.find).toHaveBeenCalledWith({ isTab: true });
    });

    it('should get author by ID with their published articles', async () => {
      authorModelMock.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockAuthor),
      });
      articleModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([mockArticle]),
            }),
          }),
        }),
      });

      const res = await service.getAuthorById(validAuthorId);
      expect(res.id).toBe(validAuthorId);
      expect(res.articles).toHaveLength(1);
    });
  });

  describe('Books & Standalone Videos', () => {
    it('should list published books', async () => {
      const execMock = jest.fn().mockResolvedValue([mockBook]);
      bookModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: execMock }),
          }),
        }),
      });
      bookModelMock.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(1) });

      const res = await service.listBooks({ limit: 10, format: 'summary', price: 'free' });
      expect(res.data).toHaveLength(1);
      expect(res.meta.total).toBe(1);
    });

    it('should get published book by slug', async () => {
      bookModelMock.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockBook),
        }),
      });

      const res = await service.getBookBySlug('zero-to-one');
      expect(res.id).toBe(validBookId);
    });

    it('should list published standalone videos', async () => {
      const execMock = jest.fn().mockResolvedValue([mockVideo]);
      videoModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: execMock }),
          }),
        }),
      });
      videoModelMock.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(1) });

      const res = await service.listVideos({ limit: 10 });
      expect(res.data).toHaveLength(1);
    });

    it('should get published video by slug', async () => {
      videoModelMock.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockVideo),
        }),
      });

      const res = await service.getVideoBySlug('pitching-your-startup');
      expect(res.id).toBe(validVideoId);
    });
  });

  describe('Unified Search', () => {
    it('should search across published courses, articles, books, and videos', async () => {
      const makeSearchChain = (items: unknown[]) => ({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                exec: jest.fn().mockResolvedValue(items),
              }),
            }),
          }),
        }),
      });

      const coursePopInstructors = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([mockCourse]) }),
        }),
      });
      courseModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: coursePopInstructors,
        }),
      });
      articleModelMock.find.mockReturnValue(makeSearchChain([mockArticle]));
      bookModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([mockBook]) }),
          }),
        }),
      });
      videoModelMock.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([mockVideo]) }),
          }),
        }),
      });

      const res = await service.search({ q: 'startup' });
      expect(coursePopInstructors).toHaveBeenCalledWith('instructorIds', 'name title avatarUrl');
      expect(res.meta.total).toBe(4);
      expect(res.data.courses).toHaveLength(1);
      expect(res.data.courses?.[0].instructorIds).toEqual([populatedInstructor]);
      expect(res.data.articles).toHaveLength(1);
      expect(res.data.books).toHaveLength(1);
      expect(res.data.videos).toHaveLength(1);
    });

    it('should throw BadRequestException if search query q is empty', async () => {
      await expect(service.search({ q: '' })).rejects.toThrow(BadRequestException);
    });
  });
});
