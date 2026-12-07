import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  COURSE_STATUSES,
  ERROR_CODES,
  ENROLLMENT_STATUSES,
  LESSON_PROGRESS_STATUSES,
  LESSON_STATUSES,
  LESSON_TYPES,
  QUESTION_TYPES,
  QUIZ_KINDS,
  QUIZ_STATUSES,
} from '@sofe/shared';
import { LearningService } from './learning.service';
import { Course, Enrollment, Lesson, LessonProgress, Quiz } from '../database/schemas';
import { MuxService } from '../media/mux.service';
import { QuizService } from '../practice/quiz.service';

describe('LearningService (Task T2.12)', () => {
  let service: LearningService;

  const mockUserId = new Types.ObjectId().toString();
  const mockCourseId = new Types.ObjectId();
  const mockLessonId = new Types.ObjectId();
  const mockModuleId = new Types.ObjectId();

  const mockCourse = {
    _id: mockCourseId,
    title: 'Venture Building Masterclass',
    slug: 'venture-building-masterclass',
    priceInr: 1499900,
    status: COURSE_STATUSES.PUBLISHED,
    modules: [
      {
        _id: mockModuleId,
        id: mockModuleId.toString(),
        title: 'Module 1: Foundations',
        order: 1,
      },
    ],
    stats: { enrolledCount: 10 },
  };

  const mockFreeCourse = {
    _id: new Types.ObjectId(),
    title: 'Free Intro to Startups',
    slug: 'free-intro-startups',
    priceInr: 0,
    status: COURSE_STATUSES.PUBLISHED,
    modules: [],
    stats: { enrolledCount: 50 },
  };

  const mockPaidLesson = {
    _id: mockLessonId,
    courseId: mockCourseId,
    moduleId: mockModuleId,
    title: 'Unit Economics Deep Dive',
    type: LESSON_TYPES.VIDEO,
    isFreePreview: false,
    isRequired: true,
    status: LESSON_STATUSES.PUBLISHED,
    durationSec: 1200,
    order: 1,
    video: {
      mux: {
        playbackId: 'test-playback-id-123',
      },
    },
  };

  const mockPreviewLesson = {
    _id: new Types.ObjectId(),
    courseId: mockCourseId,
    moduleId: mockModuleId,
    title: 'Free Preview: Course Overview',
    type: LESSON_TYPES.VIDEO,
    isFreePreview: true,
    isRequired: true,
    status: LESSON_STATUSES.PUBLISHED,
    durationSec: 600,
    order: 0,
    video: {
      mux: {
        playbackId: 'preview-playback-id-456',
      },
    },
  };

  const mockQuizId = new Types.ObjectId();
  const mockQuizLessonId = new Types.ObjectId();
  const mockQuizLesson = {
    _id: mockQuizLessonId,
    courseId: mockCourseId,
    moduleId: mockModuleId,
    title: 'Checkpoint Quiz',
    type: LESSON_TYPES.QUIZ,
    isFreePreview: false,
    isRequired: true,
    status: LESSON_STATUSES.PUBLISHED,
    order: 2,
    quiz: { quizId: mockQuizId },
  };

  const mockQuizDoc = {
    _id: mockQuizId,
    title: 'Unit Economics Checkpoint',
    kind: QUIZ_KINDS.LESSON_QUIZ,
    lessonId: mockQuizLessonId,
    status: QUIZ_STATUSES.PUBLISHED,
    passingScorePercent: 80,
    questions: [
      {
        id: 'q1',
        text: 'What measures payback efficiency?',
        type: QUESTION_TYPES.SINGLE,
        options: [
          {
            id: 'opt_a',
            text: 'CAC Payback Months',
            isCorrect: true,
            explanation: 'Measures months to recover CAC.',
          },
          {
            id: 'opt_b',
            text: 'Headcount',
            isCorrect: false,
            explanation: 'Not a payback metric.',
          },
        ],
      },
    ],
  };

  const mockEnrollmentModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
  };

  const mockLessonProgressModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
  };

  const mockCourseModel = {
    find: jest.fn(),
    findById: jest.fn(),
    findOne: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  const mockLessonModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    findById: jest.fn(),
    countDocuments: jest.fn(),
  };

  const mockQuizModel = {
    findOne: jest.fn(),
  };

  const mockMuxService = {
    generatePlaybackToken: jest.fn().mockReturnValue('signed-mux-jwt-token-xyz'),
  };

  const mockQuizService = {
    toPublicQuizDto: jest.fn((quiz: typeof mockQuizDoc) => ({
      id: quiz._id.toString(),
      title: quiz.title,
      kind: quiz.kind,
      passingScorePercent: quiz.passingScorePercent,
      questionCount: quiz.questions.length,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        text: q.text,
        type: q.type,
        options: q.options.map((o) => ({ id: o.id, text: o.text })),
      })),
    })),
    evaluateAndPersistAttempt: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LearningService,
        { provide: getModelToken(Enrollment.name), useValue: mockEnrollmentModel },
        { provide: getModelToken(LessonProgress.name), useValue: mockLessonProgressModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
        { provide: getModelToken(Lesson.name), useValue: mockLessonModel },
        { provide: getModelToken(Quiz.name), useValue: mockQuizModel },
        { provide: MuxService, useValue: mockMuxService },
        { provide: QuizService, useValue: mockQuizService },
      ],
    }).compile();

    service = module.get<LearningService>(LearningService);
  });

  describe('Lesson Access Gate (Acceptance Criteria)', () => {
    it('throws 403 ENROLLMENT_REQUIRED when unpaid user accesses a paid non-preview lesson', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue(null);

      await expect(service.getLesson(mockUserId, mockLessonId.toString())).rejects.toThrow(
        ForbiddenException,
      );

      try {
        await service.getLesson(mockUserId, mockLessonId.toString());
      } catch (err) {
        const response = (err as ForbiddenException).getResponse() as { code: string };
        expect(response.code).toBe(ERROR_CODES.ENROLLMENT_REQUIRED);
      }
    });

    it('grants access to a free preview lesson without requiring enrollment', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPreviewLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockLessonProgressModel.findOne.mockResolvedValue(null);

      const result = await service.getLesson(mockUserId, mockPreviewLesson._id.toString());
      expect(result.lesson).toEqual(mockPreviewLesson);
      expect(mockEnrollmentModel.findOne).not.toHaveBeenCalled();
    });

    it('grants access to paid lessons when the user has an active enrollment', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        status: ENROLLMENT_STATUSES.ACTIVE,
      });
      mockLessonProgressModel.findOne.mockResolvedValue({
        status: LESSON_PROGRESS_STATUSES.IN_PROGRESS,
        watchedSec: 300,
        percent: 25,
      });

      const result = await service.getLesson(mockUserId, mockLessonId.toString());
      expect(result.lesson).toEqual(mockPaidLesson);
      expect(result.progress?.watchedSec).toBe(300);
    });

    it('requires explicit enrollment for non-preview lessons even on free courses (priceInr === 0)', async () => {
      const freeLesson = {
        _id: new Types.ObjectId(),
        courseId: mockFreeCourse._id,
        title: 'Free Lesson',
        type: LESSON_TYPES.READING,
        status: LESSON_STATUSES.PUBLISHED,
        isFreePreview: false,
      };
      mockLessonModel.findOne.mockResolvedValue(freeLesson);
      mockCourseModel.findOne.mockResolvedValue(mockFreeCourse);
      mockEnrollmentModel.findOne.mockResolvedValueOnce(null);

      await expect(service.getLesson(mockUserId, freeLesson._id.toString())).rejects.toThrow(
        ForbiddenException,
      );

      mockEnrollmentModel.findOne.mockResolvedValueOnce({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockFreeCourse._id,
        status: ENROLLMENT_STATUSES.ACTIVE,
      });
      mockLessonProgressModel.findOne.mockResolvedValue(null);

      const result = await service.getLesson(mockUserId, freeLesson._id.toString());
      expect(result.lesson).toEqual(freeLesson);
    });

    it('returns sanitized PublicQuizDto without correct answers on quiz lessons', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        status: ENROLLMENT_STATUSES.ACTIVE,
      });
      mockLessonProgressModel.findOne.mockResolvedValue(null);
      mockQuizModel.findOne.mockResolvedValue(mockQuizDoc);

      const result = await service.getLesson(mockUserId, mockQuizLessonId.toString());
      expect(result.quiz).toBeDefined();
      expect(
        (result.quiz?.questions[0].options[0] as Record<string, unknown>).isCorrect,
      ).toBeUndefined();
      expect(
        (result.quiz?.questions[0].options[0] as Record<string, unknown>).explanation,
      ).toBeUndefined();
    });

    it('blocks access to unpublished lessons or lessons in unpublished courses with 404', async () => {
      mockLessonModel.findOne.mockResolvedValue(null);
      await expect(service.getLesson(mockUserId, mockLessonId.toString())).rejects.toThrow(
        NotFoundException,
      );

      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(null);
      await expect(service.getLesson(mockUserId, mockLessonId.toString())).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Free Course Enrollment Idempotency & Security', () => {
    it('enrolls in free course idempotently without duplicate records or double count increment', async () => {
      mockCourseModel.findOne.mockResolvedValue(mockFreeCourse);
      const created = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(mockUserId),
        courseId: mockFreeCourse._id,
        status: ENROLLMENT_STATUSES.ACTIVE,
      };
      mockEnrollmentModel.findOne.mockResolvedValueOnce(null);
      mockEnrollmentModel.create.mockResolvedValueOnce(created);

      const first = await service.enrollFreeCourse(mockUserId, mockFreeCourse.slug);
      expect(first).toEqual(created);
      expect(mockCourseModel.findByIdAndUpdate).toHaveBeenCalledTimes(1);

      mockEnrollmentModel.findOne.mockResolvedValueOnce(created);
      const second = await service.enrollFreeCourse(mockUserId, mockFreeCourse.slug);
      expect(second).toEqual(created);
      expect(mockEnrollmentModel.create).toHaveBeenCalledTimes(1);
      expect(mockCourseModel.findByIdAndUpdate).toHaveBeenCalledTimes(1);
    });

    it('handles concurrent duplicate-key (11000) enrollment races safely', async () => {
      mockCourseModel.findOne.mockResolvedValue(mockFreeCourse);
      const existing = { _id: new Types.ObjectId(), status: ENROLLMENT_STATUSES.ACTIVE };
      mockEnrollmentModel.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
      mockEnrollmentModel.create.mockRejectedValueOnce({ code: 11000 });

      const res = await service.enrollFreeCourse(mockUserId, mockFreeCourse.slug);
      expect(res).toEqual(existing);
      expect(mockCourseModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('blocks direct free enrollment for paid or unpublished courses', async () => {
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      await expect(service.enrollFreeCourse(mockUserId, mockCourse.slug)).rejects.toThrow(
        BadRequestException,
      );

      mockCourseModel.findOne.mockResolvedValue(null);
      await expect(service.enrollFreeCourse(mockUserId, 'draft-course')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Playback Tokens (Mux Signed Tokens)', () => {
    it('throws 403 ENROLLMENT_REQUIRED if user is not enrolled and lesson is not free preview', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue(null);

      await expect(service.getPlaybackToken(mockUserId, mockLessonId.toString())).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('generates signed token for free preview video without enrollment', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPreviewLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      const result = await service.getPlaybackToken(mockUserId, mockPreviewLesson._id.toString());
      expect(result.token).toBe('signed-mux-jwt-token-xyz');
      expect(result.playbackId).toBe('preview-playback-id-456');
      expect(mockMuxService.generatePlaybackToken).toHaveBeenCalledWith('preview-playback-id-456');
    });

    it('generates signed token for paid lesson when enrolled', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({ status: ENROLLMENT_STATUSES.ACTIVE });

      const result = await service.getPlaybackToken(mockUserId, mockLessonId.toString());
      expect(result.token).toBe('signed-mux-jwt-token-xyz');
      expect(result.playbackId).toBe('test-playback-id-123');
      expect(mockMuxService.generatePlaybackToken).toHaveBeenCalledWith('test-playback-id-123');
    });

    it('throws NotFoundException for invalid lesson ID', async () => {
      await expect(service.getPlaybackToken(mockUserId, 'invalid-id')).rejects.toThrow();
    });

    it('throws BadRequestException if lesson is not a video lesson', async () => {
      mockLessonModel.findOne.mockResolvedValue({
        _id: mockLessonId,
        courseId: mockCourseId,
        title: 'Reading Lesson',
        type: LESSON_TYPES.READING,
        status: LESSON_STATUSES.PUBLISHED,
      });
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      await expect(service.getPlaybackToken(mockUserId, mockLessonId.toString())).rejects.toThrow();
    });

    it('throws NotFoundException if video lesson has no playbackId configured', async () => {
      mockLessonModel.findOne.mockResolvedValue({
        _id: mockLessonId,
        courseId: mockCourseId,
        title: 'Video Lesson without asset',
        type: LESSON_TYPES.VIDEO,
        status: LESSON_STATUSES.PUBLISHED,
        video: { mux: {} },
      });
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      await expect(service.getPlaybackToken(mockUserId, mockLessonId.toString())).rejects.toThrow();
    });
  });

  describe('Progress Tracking & Course Completion', () => {
    it('updates lesson progress and recalculates course completion', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        status: ENROLLMENT_STATUSES.ACTIVE,
        progress: { completedLessonCount: 0, percent: 0 },
        save: jest.fn().mockResolvedValue(true),
      });

      mockLessonProgressModel.findOneAndUpdate.mockResolvedValue({
        status: LESSON_PROGRESS_STATUSES.COMPLETED,
        watchedSec: 1200,
        percent: 100,
      });

      mockLessonModel.countDocuments.mockResolvedValueOnce(2).mockResolvedValueOnce(2);

      mockLessonProgressModel.find.mockResolvedValue([
        { lessonId: mockLessonId, status: LESSON_PROGRESS_STATUSES.COMPLETED },
        { lessonId: mockPreviewLesson._id, status: LESSON_PROGRESS_STATUSES.COMPLETED },
      ]);

      const result = await service.updateProgress(mockUserId, mockLessonId.toString(), {
        watchedSec: 1200,
        percent: 100,
        completed: true,
      });

      expect(result.progress.status).toBe(LESSON_PROGRESS_STATUSES.COMPLETED);
      expect(result.enrollmentProgress?.percent).toBe(100);
      expect(result.courseCompleted).toBe(true);
    });

    it('rejects direct progress completion on quiz lessons to prevent bypassing quiz grading', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      await expect(
        service.updateProgress(mockUserId, mockQuizLessonId.toString(), {
          watchedSec: 0,
          percent: 100,
          completed: true,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects direct incomplete progress updates on quiz lessons without bypassQuizGuard', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      await expect(
        service.updateProgress(mockUserId, mockQuizLessonId.toString(), {
          watchedSec: 0,
          percent: 50,
          completed: false,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('preserves completed status, completedAt, watchedSec, and percent against stale or incomplete updates', async () => {
      const originalCompletedAt = new Date('2026-12-01T10:00:00.000Z');
      mockLessonModel.findOne.mockResolvedValue(mockPaidLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockLessonProgressModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        lessonId: mockLessonId,
        status: LESSON_PROGRESS_STATUSES.COMPLETED,
        watchedSec: 1200,
        percent: 100,
        completedAt: originalCompletedAt,
      });
      mockEnrollmentModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        status: ENROLLMENT_STATUSES.COMPLETED,
        progress: { completedLessonCount: 1, percent: 100 },
        save: jest.fn().mockResolvedValue(true),
      });
      mockLessonProgressModel.findOneAndUpdate.mockImplementation((_q, update) =>
        Promise.resolve(update.$set),
      );
      mockLessonModel.countDocuments.mockResolvedValueOnce(1).mockResolvedValueOnce(1);
      mockLessonProgressModel.find.mockResolvedValue([
        { lessonId: mockLessonId, status: LESSON_PROGRESS_STATUSES.COMPLETED },
      ]);

      const result = await service.updateProgress(mockUserId, mockLessonId.toString(), {
        watchedSec: 30,
        percent: 5,
        completed: false,
      });

      expect(result.progress.status).toBe(LESSON_PROGRESS_STATUSES.COMPLETED);
      expect(result.progress.watchedSec).toBe(1200);
      expect(result.progress.percent).toBe(100);
      expect(result.progress.completedAt).toEqual(originalCompletedAt);
      expect(result.enrollmentProgress?.percent).toBe(100);
    });
  });

  describe('Server-Side Lesson Quiz Grading & Security', () => {
    it('rejects unauthorized learner attempting to submit lesson quiz', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue(null);

      await expect(
        service.submitLessonQuiz(mockUserId, mockQuizLessonId.toString(), {
          answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }],
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects unrelated quizId supplied in request or mismatched quiz.lessonId', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({ status: ENROLLMENT_STATUSES.ACTIVE });

      const unrelatedQuizId = new Types.ObjectId().toString();
      await expect(
        service.submitLessonQuiz(mockUserId, mockQuizLessonId.toString(), {
          quizId: unrelatedQuizId,
          answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }],
        }),
      ).rejects.toThrow(ForbiddenException);

      mockQuizModel.findOne.mockResolvedValueOnce({
        ...mockQuizDoc,
        lessonId: new Types.ObjectId(),
      });
      await expect(
        service.submitLessonQuiz(mockUserId, mockQuizLessonId.toString(), {
          answers: [{ questionId: 'q1', selectedOptionIds: ['opt_a'] }],
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('grades lesson quiz server-side and hides correctOptionIds when failed', async () => {
      mockLessonModel.findOne.mockResolvedValue(mockQuizLesson);
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({
        userId: new Types.ObjectId(mockUserId),
        courseId: mockCourseId,
        status: ENROLLMENT_STATUSES.ACTIVE,
        progress: { completedLessonCount: 0, percent: 0 },
        save: jest.fn().mockResolvedValue(true),
      });
      mockQuizModel.findOne.mockResolvedValue(mockQuizDoc);
      mockLessonProgressModel.findOne.mockResolvedValue(null);
      mockLessonProgressModel.findOneAndUpdate.mockResolvedValue({
        status: LESSON_PROGRESS_STATUSES.IN_PROGRESS,
        percent: 0,
        quizScore: 0,
      });
      mockLessonModel.countDocuments.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
      mockLessonProgressModel.find.mockResolvedValue([]);

      mockQuizService.evaluateAndPersistAttempt.mockResolvedValueOnce({
        attemptId: 'att-fail',
        quizId: mockQuizId.toString(),
        quizTitle: mockQuizDoc.title,
        score: 0,
        passed: false,
        passingScorePercent: 80,
        pointsAwarded: 0,
        totalQuestions: 1,
        correctQuestions: 0,
        questionsResult: [
          {
            questionId: 'q1',
            questionText: 'What measures payback efficiency?',
            type: QUESTION_TYPES.SINGLE,
            selectedOptionIds: ['opt_b'],
            correctOptionIds: ['opt_a'],
            isCorrect: false,
            explanation: 'Measures months to recover CAC.',
          },
        ],
        completedAt: new Date().toISOString(),
      });

      const res = await service.submitLessonQuiz(mockUserId, mockQuizLessonId.toString(), {
        answers: [{ questionId: 'q1', selectedOptionIds: ['opt_b'] }],
      });

      expect(res.score).toBe(0);
      expect(res.passed).toBe(false);
      expect(res.questionsResult[0].explanation).toBe('Measures months to recover CAC.');
      expect((res.questionsResult[0] as Record<string, unknown>).correctOptionIds).toBeUndefined();
      expect(res.courseCompleted).toBe(false);
    });
  });

  describe('Curriculum Delivery', () => {
    it('throws 403 ENROLLMENT_REQUIRED if user is not enrolled (paid or free)', async () => {
      mockCourseModel.findOne.mockResolvedValue(mockFreeCourse);
      mockEnrollmentModel.findOne.mockResolvedValue(null);

      await expect(
        service.getCourseCurriculum(mockUserId, mockFreeCourse._id.toString()),
      ).rejects.toThrow(ForbiddenException);
    });

    it('returns curriculum outline with progress when user is enrolled', async () => {
      mockCourseModel.findOne.mockResolvedValue(mockCourse);
      mockEnrollmentModel.findOne.mockResolvedValue({ status: ENROLLMENT_STATUSES.ACTIVE });

      const lessonList = [mockPreviewLesson, mockPaidLesson];
      mockLessonModel.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(lessonList),
      });

      mockLessonProgressModel.find.mockResolvedValue([
        {
          lessonId: mockPreviewLesson._id,
          status: LESSON_PROGRESS_STATUSES.COMPLETED,
          watchedSec: 600,
          percent: 100,
        },
      ]);

      const curriculum = await service.getCourseCurriculum(mockUserId, mockCourseId.toString());
      expect(curriculum.modules.length).toBe(1);
      const firstModule = curriculum.modules[0];
      expect(firstModule.lessons.length).toBe(2);
      expect(firstModule.lessons[0].status).toBe(LESSON_PROGRESS_STATUSES.COMPLETED);
      expect(firstModule.lessons[1].status).toBe('not_started');
    });
  });

  describe('Continue Learning', () => {
    it('returns the last accessed unfinished lesson', async () => {
      const activeEnrollment = {
        courseId: mockCourseId,
        progress: {
          lastLessonId: mockPaidLesson._id,
          lastAccessedAt: new Date(),
        },
      };

      mockEnrollmentModel.findOne.mockReturnValue({
        sort: jest.fn().mockResolvedValue(activeEnrollment),
      });
      mockCourseModel.findOne.mockResolvedValue(mockCourse);

      mockLessonModel.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([mockPreviewLesson, mockPaidLesson]),
      });

      mockLessonProgressModel.find.mockResolvedValue([
        { lessonId: mockPreviewLesson._id, status: LESSON_PROGRESS_STATUSES.COMPLETED },
        {
          lessonId: mockPaidLesson._id,
          status: LESSON_PROGRESS_STATUSES.IN_PROGRESS,
          watchedSec: 300,
        },
      ]);

      const next = await service.getContinueLesson(mockUserId);
      expect(next).not.toBeNull();
      expect(next?.lesson._id).toEqual(mockPaidLesson._id);
      expect(next?.progress?.watchedSec).toBe(300);
    });
  });

  describe('Enrollments List (Phase 2.1)', () => {
    it('lists enrollments scoped to userId and populates course instructorIds and categoryId', async () => {
      const populatedInstructor = {
        _id: new Types.ObjectId(),
        name: 'Kunal Shah',
        title: 'Founder',
        avatarUrl: 'https://example.com/kunal.jpg',
      };
      const enrolledRow = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(mockUserId),
        status: ENROLLMENT_STATUSES.ACTIVE,
        courseId: {
          ...mockCourse,
          instructorIds: [populatedInstructor],
          categoryId: { _id: new Types.ObjectId(), name: 'Strategy', slug: 'strategy' },
        },
        progress: {
          completedLessonCount: 1,
          percent: 50,
          lastLessonId: { _id: mockPaidLesson._id, title: mockPaidLesson.title, order: 1 },
        },
      };

      const populateLastLessonMock = jest.fn().mockResolvedValue([enrolledRow]);
      const populateCourseMock = jest.fn().mockReturnValue({
        populate: populateLastLessonMock,
      });
      const sortMock = jest.fn().mockReturnValue({
        populate: populateCourseMock,
      });
      mockEnrollmentModel.find.mockReturnValue({ sort: sortMock });

      const result = await service.listEnrollments(mockUserId);

      expect(mockEnrollmentModel.find).toHaveBeenCalledWith({
        userId: new Types.ObjectId(mockUserId),
        status: { $in: [ENROLLMENT_STATUSES.ACTIVE, ENROLLMENT_STATUSES.COMPLETED] },
      });
      expect(sortMock).toHaveBeenCalledWith({ 'progress.lastAccessedAt': -1 });
      expect(populateCourseMock).toHaveBeenCalledWith({
        path: 'courseId',
        select: 'title slug subtitle thumbnailUrl level priceInr stats instructorIds categoryId',
        populate: [
          { path: 'instructorIds', select: 'name title avatarUrl' },
          { path: 'categoryId', select: 'name slug' },
        ],
      });
      expect(populateLastLessonMock).toHaveBeenCalledWith({
        path: 'progress.lastLessonId',
        select: 'title order type durationSec',
        match: { status: LESSON_STATUSES.PUBLISHED },
      });
      expect(result).toHaveLength(1);
      expect((result[0].courseId as unknown as { instructorIds: unknown[] }).instructorIds).toEqual(
        [populatedInstructor],
      );
    });

    it('returns empty array when learner has no active or completed enrollments', async () => {
      mockEnrollmentModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await service.listEnrollments(mockUserId);
      expect(result).toEqual([]);
    });
  });
});
