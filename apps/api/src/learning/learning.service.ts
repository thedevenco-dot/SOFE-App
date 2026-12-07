import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  COURSE_STATUSES,
  ERROR_CODES,
  ENROLLMENT_SOURCES,
  ENROLLMENT_STATUSES,
  LESSON_PROGRESS_STATUSES,
  LESSON_STATUSES,
  LESSON_TYPES,
  QUIZ_STATUSES,
  type LessonProgressStatus,
  type PlaybackTokenResponseDto,
  type PublicQuizDto,
  type SubmitQuizAttemptDto,
} from '@sofe/shared';
import {
  Course,
  CourseDocument,
  Enrollment,
  EnrollmentDocument,
  Lesson,
  LessonDocument,
  LessonProgress,
  LessonProgressDocument,
  Quiz,
  QuizDocument,
} from '../database/schemas';
import { MuxService } from '../media/mux.service';
import { QuizService } from '../practice/quiz.service';

export interface LessonProgressUpdateDto {
  watchedSec: number;
  percent: number;
  completed: boolean;
}

export interface SubmitLessonQuizDto extends SubmitQuizAttemptDto {
  quizId?: string;
}

@Injectable()
export class LearningService {
  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(LessonProgress.name)
    private readonly lessonProgressModel: Model<LessonProgressDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Lesson.name)
    private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(Quiz.name)
    private readonly quizModel: Model<QuizDocument>,
    private readonly muxService: MuxService,
    private readonly quizService: QuizService,
  ) {}

  /**
   * Helper: Resolves a published Course by ObjectId string or URL slug.
   */
  private async findPublishedCourseByIdOrSlug(idOrSlug: string): Promise<CourseDocument> {
    const isObjectId = Types.ObjectId.isValid(idOrSlug) && idOrSlug.length === 24;
    const query = isObjectId
      ? { _id: idOrSlug, status: COURSE_STATUSES.PUBLISHED }
      : { slug: idOrSlug, status: COURSE_STATUSES.PUBLISHED };
    const course = await this.courseModel.findOne(query);
    if (!course) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Course not found',
      });
    }
    return course;
  }

  /**
   * Helper: Resolves a published Lesson whose parent Course is also published.
   */
  private async findPublishedLessonById(lessonId: string): Promise<LessonDocument> {
    if (!Types.ObjectId.isValid(lessonId)) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Invalid lesson ID',
      });
    }

    const lesson = await this.lessonModel.findOne({
      _id: lessonId,
      status: LESSON_STATUSES.PUBLISHED,
    });
    if (!lesson) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Lesson not found',
      });
    }

    const parentCourse = await this.courseModel.findOne({
      _id: lesson.courseId,
      status: COURSE_STATUSES.PUBLISHED,
    });
    if (!parentCourse) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Course not found',
      });
    }

    return lesson;
  }

  /**
   * Verifies if a user has an active or completed enrollment in a published course.
   * Both free and paid courses require explicit enrollment for non-preview access.
   */
  async checkCourseAccess(userId: string, courseId: Types.ObjectId): Promise<boolean> {
    const course = await this.courseModel.findOne({
      _id: courseId,
      status: COURSE_STATUSES.PUBLISHED,
    });
    if (!course) return false;

    const enrollment = await this.enrollmentModel.findOne({
      userId: new Types.ObjectId(userId),
      courseId,
      status: { $in: [ENROLLMENT_STATUSES.ACTIVE, ENROLLMENT_STATUSES.COMPLETED] },
    });

    return Boolean(enrollment);
  }

  /**
   * GET /enrollments
   * Lists all active or completed enrollments for the learner with populated course info.
   */
  async listEnrollments(userId: string) {
    const enrollments = await this.enrollmentModel
      .find({
        userId: new Types.ObjectId(userId),
        status: { $in: [ENROLLMENT_STATUSES.ACTIVE, ENROLLMENT_STATUSES.COMPLETED] },
      })
      .sort({ 'progress.lastAccessedAt': -1 })
      .populate({
        path: 'courseId',
        select: 'title slug subtitle thumbnailUrl level priceInr stats instructorIds categoryId',
        populate: [
          { path: 'instructorIds', select: 'name title avatarUrl' },
          { path: 'categoryId', select: 'name slug' },
        ],
      })
      .populate({
        path: 'progress.lastLessonId',
        select: 'title order type durationSec',
        match: { status: LESSON_STATUSES.PUBLISHED },
      });

    return enrollments;
  }

  /**
   * POST /courses/:id/enroll
   * Idempotently enrolls a learner in a published free course.
   */
  async enrollFreeCourse(userId: string, courseIdOrSlug: string) {
    const course = await this.findPublishedCourseByIdOrSlug(courseIdOrSlug);
    if (course.priceInr > 0) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_FAILED,
        message: 'Paid courses require checkout and payment before enrollment.',
      });
    }

    const uId = new Types.ObjectId(userId);
    const cId = course._id as Types.ObjectId;

    const existing = await this.enrollmentModel.findOne({ userId: uId, courseId: cId });
    if (existing) {
      if (existing.status === ENROLLMENT_STATUSES.REVOKED) {
        throw new ForbiddenException({
          code: ERROR_CODES.FORBIDDEN,
          message: 'Your enrollment in this course has been revoked.',
        });
      }
      return existing;
    }

    try {
      const enrollment = await this.enrollmentModel.create({
        userId: uId,
        courseId: cId,
        source: ENROLLMENT_SOURCES.FREE,
        status: ENROLLMENT_STATUSES.ACTIVE,
        progress: {
          completedLessonCount: 0,
          percent: 0,
          lastAccessedAt: new Date(),
        },
      });

      await this.courseModel.findByIdAndUpdate(cId, {
        $inc: { 'stats.enrolledCount': 1 },
      });

      return enrollment;
    } catch (err: unknown) {
      const mongoCode = (err as { code?: number } | null)?.code;
      if (mongoCode === 11000) {
        const raced = await this.enrollmentModel.findOne({ userId: uId, courseId: cId });
        if (raced) return raced;
      }
      throw err;
    }
  }

  /**
   * GET /courses/:id/curriculum
   * Returns complete published course curriculum with user's lesson progress.
   */
  async getCourseCurriculum(userId: string, courseIdOrSlug: string) {
    const course = await this.findPublishedCourseByIdOrSlug(courseIdOrSlug);
    const hasAccess = await this.checkCourseAccess(userId, course._id as Types.ObjectId);

    if (!hasAccess) {
      throw new ForbiddenException({
        code: ERROR_CODES.ENROLLMENT_REQUIRED,
        message: 'Enrollment required to access course curriculum',
      });
    }

    const lessons = await this.lessonModel
      .find({ courseId: course._id, status: LESSON_STATUSES.PUBLISHED })
      .sort({ order: 1 });

    const progressList = await this.lessonProgressModel.find({
      userId: new Types.ObjectId(userId),
      courseId: course._id,
    });

    const progressMap = new Map<string, LessonProgressDocument>();
    for (const prog of progressList) {
      progressMap.set(prog.lessonId.toString(), prog);
    }

    const sortedModules = [...(course.modules || [])].sort((a, b) => a.order - b.order);
    const modules = sortedModules.map((mod) => {
      const modIdStr = mod._id ? mod._id.toString() : '';
      const moduleLessons = lessons
        .filter((l) => l.moduleId.toString() === modIdStr)
        .sort((a, b) => a.order - b.order);
      return {
        id: modIdStr,
        title: mod.title,
        order: mod.order,
        lessons: moduleLessons.map((l) => {
          const prog = progressMap.get(l._id.toString());
          return {
            id: l._id,
            title: l.title,
            type: l.type,
            durationSec: l.durationSec || 0,
            order: l.order,
            isFreePreview: l.isFreePreview,
            isRequired: l.isRequired,
            status: prog?.status || 'not_started',
            watchedSec: prog?.watchedSec || 0,
            percent: prog?.percent || 0,
            completedAt: prog?.completedAt,
          };
        }),
      };
    });

    return {
      courseId: course._id,
      courseTitle: course.title,
      modules,
    };
  }

  /**
   * GET /courses/:id/resources
   * Returns all downloadable resources for published lessons in the enrolled course.
   */
  async getCourseResources(userId: string, courseIdOrSlug: string) {
    const course = await this.findPublishedCourseByIdOrSlug(courseIdOrSlug);
    const hasAccess = await this.checkCourseAccess(userId, course._id as Types.ObjectId);

    if (!hasAccess) {
      throw new ForbiddenException({
        code: ERROR_CODES.ENROLLMENT_REQUIRED,
        message: 'Enrollment required to access course resources',
      });
    }

    const lessons = await this.lessonModel.find({
      courseId: course._id,
      status: LESSON_STATUSES.PUBLISHED,
      $or: [{ type: LESSON_TYPES.RESOURCE }, { 'resource.resources.0': { $exists: true } }],
    });

    const resources = lessons.flatMap((l) =>
      (l.resource?.resources || []).map((r) => ({
        lessonId: l._id,
        lessonTitle: l.title,
        title: r.title,
        url: r.url,
        kind: r.kind,
      })),
    );

    return {
      courseId: course._id,
      resources,
    };
  }

  /**
   * GET /courses/continue
   * Returns the learner's most recently accessed unfinished published lesson.
   */
  async getContinueLesson(userId: string, courseIdOrSlug?: string) {
    const uId = new Types.ObjectId(userId);

    let targetCourseId: Types.ObjectId | undefined;
    if (courseIdOrSlug) {
      const course = await this.findPublishedCourseByIdOrSlug(courseIdOrSlug);
      targetCourseId = course._id as Types.ObjectId;
    }

    const enrollmentQuery: Record<string, unknown> = {
      userId: uId,
      status: ENROLLMENT_STATUSES.ACTIVE,
    };
    if (targetCourseId) {
      enrollmentQuery.courseId = targetCourseId;
    }

    const activeEnrollment = await this.enrollmentModel
      .findOne(enrollmentQuery)
      .sort({ 'progress.lastAccessedAt': -1 });

    if (!activeEnrollment) {
      return null;
    }

    const course = await this.courseModel.findOne({
      _id: activeEnrollment.courseId,
      status: COURSE_STATUSES.PUBLISHED,
    });
    if (!course) {
      return null;
    }

    const lessons = await this.lessonModel
      .find({ courseId: activeEnrollment.courseId, status: LESSON_STATUSES.PUBLISHED })
      .sort({ order: 1 });

    if (lessons.length === 0) {
      return null;
    }

    // Order lessons by course module order then lesson order
    const moduleOrderMap = new Map<string, number>();
    for (const mod of course.modules || []) {
      if (mod._id) {
        moduleOrderMap.set(mod._id.toString(), mod.order);
      }
    }
    const orderedLessons = [...lessons].sort((a, b) => {
      const modA = moduleOrderMap.get(a.moduleId.toString()) ?? Number.MAX_SAFE_INTEGER;
      const modB = moduleOrderMap.get(b.moduleId.toString()) ?? Number.MAX_SAFE_INTEGER;
      if (modA !== modB) return modA - modB;
      return a.order - b.order;
    });

    const progressList = await this.lessonProgressModel.find({
      userId: uId,
      courseId: activeEnrollment.courseId,
    });
    const completedLessonIds = new Set(
      progressList
        .filter((p) => p.status === LESSON_PROGRESS_STATUSES.COMPLETED)
        .map((p) => p.lessonId.toString()),
    );

    if (activeEnrollment.progress.lastLessonId) {
      const lastId = activeEnrollment.progress.lastLessonId.toString();
      if (!completedLessonIds.has(lastId)) {
        const lastLesson = orderedLessons.find((l) => l._id.toString() === lastId);
        if (lastLesson) {
          const prog = progressList.find((p) => p.lessonId.toString() === lastId);
          return {
            courseId: activeEnrollment.courseId,
            lesson: lastLesson,
            progress: prog || null,
          };
        }
      }
    }

    const nextUncompleted = orderedLessons.find((l) => !completedLessonIds.has(l._id.toString()));
    if (nextUncompleted) {
      const prog = progressList.find(
        (p) => p.lessonId.toString() === nextUncompleted._id.toString(),
      );
      return {
        courseId: activeEnrollment.courseId,
        lesson: nextUncompleted,
        progress: prog || null,
      };
    }

    return {
      courseId: activeEnrollment.courseId,
      lesson: orderedLessons[0],
      progress:
        progressList.find((p) => p.lessonId.toString() === orderedLessons[0]._id.toString()) ||
        null,
    };
  }

  /**
   * GET /lessons/:id
   * Lesson access gate: requires enrollment unless isFreePreview is true.
   * For quiz lessons, attaches sanitized PublicQuizDto (no correct answers or explanations).
   */
  async getLesson(userId: string, lessonId: string) {
    const lesson = await this.findPublishedLessonById(lessonId);

    if (!lesson.isFreePreview) {
      const hasAccess = await this.checkCourseAccess(userId, lesson.courseId);
      if (!hasAccess) {
        throw new ForbiddenException({
          code: ERROR_CODES.ENROLLMENT_REQUIRED,
          message: 'Enrollment required to access this lesson',
        });
      }
    }

    const progress = await this.lessonProgressModel.findOne({
      userId: new Types.ObjectId(userId),
      lessonId: lesson._id,
    });

    let quiz: PublicQuizDto | null = null;
    if (lesson.type === LESSON_TYPES.QUIZ && lesson.quiz?.quizId) {
      const quizDoc = await this.quizModel.findOne({
        _id: lesson.quiz.quizId,
        status: QUIZ_STATUSES.PUBLISHED,
      });
      if (quizDoc && (!quizDoc.lessonId || quizDoc.lessonId.toString() === lesson._id.toString())) {
        quiz = this.quizService
          ? this.quizService.toPublicQuizDto(quizDoc)
          : {
              id: quizDoc._id.toString(),
              title: quizDoc.title,
              kind: quizDoc.kind,
              passingScorePercent: quizDoc.passingScorePercent,
              questionCount: quizDoc.questions.length,
              questions: quizDoc.questions.map((q) => ({
                id: q.id,
                text: q.text,
                type: q.type,
                options: q.options.map((o) => ({ id: o.id, text: o.text })),
              })),
            };
      }
    }

    return {
      lesson,
      progress: progress || null,
      ...(quiz ? { quiz } : {}),
    };
  }

  /**
   * POST /lessons/:id/playback-token
   * Access check + signed Mux playback token generation.
   */
  async getPlaybackToken(userId: string, lessonId: string): Promise<PlaybackTokenResponseDto> {
    const lesson = await this.findPublishedLessonById(lessonId);

    if (lesson.type !== LESSON_TYPES.VIDEO) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Playback tokens are only available for video lessons',
      });
    }

    const playbackId = lesson.video?.mux?.playbackId;
    if (!playbackId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'No video playback source configured for this lesson',
      });
    }

    if (!lesson.isFreePreview) {
      const hasAccess = await this.checkCourseAccess(userId, lesson.courseId);
      if (!hasAccess) {
        throw new ForbiddenException({
          code: ERROR_CODES.ENROLLMENT_REQUIRED,
          message: 'Enrollment required to generate playback token',
        });
      }
    }

    const token = this.muxService.generatePlaybackToken(playbackId);

    return {
      token,
      playbackId,
    };
  }

  /**
   * POST /lessons/:id/progress
   * Updates lesson progress and recalculates course completion percentage across published required lessons.
   */
  async updateProgress(
    userId: string,
    lessonId: string,
    dto: LessonProgressUpdateDto,
    internal?: { quizScore?: number; bypassQuizGuard?: boolean },
  ) {
    const lesson = await this.findPublishedLessonById(lessonId);

    if (lesson.type === LESSON_TYPES.QUIZ && !internal?.bypassQuizGuard) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Quiz lessons must be updated by submitting quiz answers.',
      });
    }

    if (!lesson.isFreePreview) {
      const hasAccess = await this.checkCourseAccess(userId, lesson.courseId);
      if (!hasAccess) {
        throw new ForbiddenException({
          code: ERROR_CODES.ENROLLMENT_REQUIRED,
          message: 'Enrollment required to update progress',
        });
      }
    }

    const uId = new Types.ObjectId(userId);
    const lId = lesson._id as Types.ObjectId;
    const cId = lesson.courseId;

    const existingProgress = await this.lessonProgressModel.findOne({
      userId: uId,
      lessonId: lId,
    });
    const wasCompleted = existingProgress?.status === LESSON_PROGRESS_STATUSES.COMPLETED;
    const isCompleted = wasCompleted || dto.completed;
    const newStatus: LessonProgressStatus = isCompleted
      ? LESSON_PROGRESS_STATUSES.COMPLETED
      : LESSON_PROGRESS_STATUSES.IN_PROGRESS;
    const nextWatchedSec = Math.max(existingProgress?.watchedSec ?? 0, dto.watchedSec);
    const nextPercent = Math.min(
      100,
      Math.max(
        existingProgress?.percent ?? 0,
        dto.percent,
        dto.completed && !internal?.bypassQuizGuard ? 100 : 0,
      ),
    );
    const completedAt =
      wasCompleted && existingProgress?.completedAt
        ? existingProgress.completedAt
        : isCompleted
          ? new Date()
          : undefined;

    const progress = await this.lessonProgressModel.findOneAndUpdate(
      { userId: uId, lessonId: lId },
      {
        $set: {
          courseId: cId,
          status: newStatus,
          watchedSec: nextWatchedSec,
          percent: nextPercent,
          lastEventAt: new Date(),
          ...(internal?.quizScore !== undefined ? { quizScore: internal.quizScore } : {}),
          ...(completedAt ? { completedAt } : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const enrollment = await this.enrollmentModel.findOne({
      userId: uId,
      courseId: cId,
      status: { $in: [ENROLLMENT_STATUSES.ACTIVE, ENROLLMENT_STATUSES.COMPLETED] },
    });

    if (enrollment) {
      const totalRequired = await this.lessonModel.countDocuments({
        courseId: cId,
        isRequired: true,
        status: LESSON_STATUSES.PUBLISHED,
      });

      const completedProgress = await this.lessonProgressModel.find({
        userId: uId,
        courseId: cId,
        status: LESSON_PROGRESS_STATUSES.COMPLETED,
      });

      const completedLessonIds = completedProgress.map((p) => p.lessonId);
      const completedRequiredCount = await this.lessonModel.countDocuments({
        _id: { $in: completedLessonIds },
        courseId: cId,
        isRequired: true,
        status: LESSON_STATUSES.PUBLISHED,
      });

      const percent =
        totalRequired > 0
          ? Math.min(100, Math.round((completedRequiredCount / totalRequired) * 100))
          : 100;

      const isCourseCompleted = percent === 100 && totalRequired > 0;

      enrollment.progress.completedLessonCount = completedRequiredCount;
      enrollment.progress.percent = percent;
      enrollment.progress.lastLessonId = lId;
      enrollment.progress.lastAccessedAt = new Date();

      if (isCourseCompleted && enrollment.status !== ENROLLMENT_STATUSES.COMPLETED) {
        enrollment.status = ENROLLMENT_STATUSES.COMPLETED;
        enrollment.completedAt = new Date();
      }

      await enrollment.save();
    }

    return {
      progress,
      enrollmentProgress: enrollment ? enrollment.progress : null,
      courseCompleted: enrollment?.status === ENROLLMENT_STATUSES.COMPLETED,
    };
  }

  /**
   * POST /lessons/:id/quiz/submit
   * Grades submitted answers strictly on the backend against the lesson's bound Quiz,
   * persists the quiz attempt, and updates lesson & enrollment progress.
   */
  async submitLessonQuiz(userId: string, lessonId: string, dto: SubmitLessonQuizDto, tz?: string) {
    const lesson = await this.findPublishedLessonById(lessonId);

    if (lesson.type !== LESSON_TYPES.QUIZ) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Quiz submission is only valid for quiz lessons',
      });
    }

    if (!lesson.quiz?.quizId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'No quiz configured for this lesson',
      });
    }

    if (!lesson.isFreePreview) {
      const hasAccess = await this.checkCourseAccess(userId, lesson.courseId);
      if (!hasAccess) {
        throw new ForbiddenException({
          code: ERROR_CODES.ENROLLMENT_REQUIRED,
          message: 'Enrollment required to submit lesson quiz',
        });
      }
    }

    const boundQuizId = lesson.quiz.quizId.toString();
    if (dto.quizId && dto.quizId !== boundQuizId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Quiz does not belong to this lesson',
      });
    }

    const quiz = await this.quizModel.findOne({
      _id: lesson.quiz.quizId,
      status: QUIZ_STATUSES.PUBLISHED,
    });
    if (!quiz) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Quiz not found or is not published',
      });
    }

    if (quiz.lessonId && quiz.lessonId.toString() !== lesson._id.toString()) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Quiz does not belong to this lesson',
      });
    }

    if (!this.quizService) {
      throw new Error('QuizService is required to grade lesson quizzes');
    }

    const graded = await this.quizService.evaluateAndPersistAttempt(
      userId,
      quiz,
      { answers: dto.answers },
      tz,
      { strictAnswers: true },
    );

    const existingProgress = await this.lessonProgressModel.findOne({
      userId: new Types.ObjectId(userId),
      lessonId: lesson._id,
    });
    const alreadyCompleted = existingProgress?.status === LESSON_PROGRESS_STATUSES.COMPLETED;

    const progressUpdate = await this.updateProgress(
      userId,
      lessonId,
      {
        watchedSec: existingProgress?.watchedSec ?? 0,
        percent: Math.max(existingProgress?.percent ?? 0, graded.score),
        completed: alreadyCompleted || graded.passed,
      },
      { quizScore: graded.score, bypassQuizGuard: true },
    );

    const sanitizedQuestionsResult = graded.questionsResult.map((q) => ({
      questionId: q.questionId,
      questionText: q.questionText,
      type: q.type,
      selectedOptionIds: q.selectedOptionIds,
      isCorrect: q.isCorrect,
      explanation: q.explanation,
      ...(graded.passed ? { correctOptionIds: q.correctOptionIds } : {}),
    }));

    return {
      attemptId: graded.attemptId,
      quizId: graded.quizId,
      quizTitle: graded.quizTitle,
      score: graded.score,
      passed: graded.passed,
      passingScorePercent: graded.passingScorePercent,
      pointsAwarded: graded.pointsAwarded,
      totalQuestions: graded.totalQuestions,
      correctQuestions: graded.correctQuestions,
      questionsResult: sanitizedQuestionsResult,
      completedAt: graded.completedAt,
      progress: progressUpdate.progress,
      enrollmentProgress: progressUpdate.enrollmentProgress,
      courseCompleted: progressUpdate.courseCompleted,
    };
  }
}
