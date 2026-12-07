import mongoose, { type Schema } from 'mongoose';
import {
  User,
  UserSchema,
  AdminUser,
  AdminUserSchema,
  AuditLog,
  AuditLogSchema,
  AppConfig,
  AppConfigSchema,
  CourseCategory,
  CourseCategorySchema,
  Instructor,
  InstructorSchema,
  Topic,
  TopicSchema,
  Author,
  AuthorSchema,
  Course,
  CourseSchema,
  Lesson,
  LessonSchema,
  Article,
  ArticleSchema,
  Book,
  BookSchema,
  Video,
  VideoSchema,
  Quote,
  QuoteSchema,
  Word,
  WordSchema,
  WebhookEvent,
  WebhookEventSchema,
  Enrollment,
  EnrollmentSchema,
  LessonProgress,
  LessonProgressSchema,
  ContentVersion,
  ContentVersionSchema,
  Bookmark,
  BookmarkSchema,
  TopicFollow,
  TopicFollowSchema,
  VisionBoardItem,
  VisionBoardItemSchema,
  DailyPlan,
  DailyPlanSchema,
  PointsLedger,
  PointsLedgerSchema,
  StreakDay,
  StreakDaySchema,
  Quiz,
  QuizSchema,
  PracticeAttempt,
  PracticeAttemptSchema,
  PracticeSchedule,
  PracticeScheduleSchema,
  Reward,
  RewardSchema,
  RewardRedemption,
  RewardRedemptionSchema,
  GlobalPracticeSchedule,
  GlobalPracticeScheduleSchema,
  ReflectionPrompt,
  ReflectionPromptSchema,
  Achievement,
  AchievementSchema,
  UserAchievement,
  UserAchievementSchema,
  Project,
  ProjectSchema,
  Notification,
  NotificationSchema,
  PushCampaign,
  PushCampaignSchema,
} from '../schemas';

export interface IndexModelDefinition {
  collectionName: string;
  modelName: string;
  schema: Schema;
}

export const DATABASE_INDEX_DEFINITIONS: readonly IndexModelDefinition[] = [
  { collectionName: 'users', modelName: User.name, schema: UserSchema },
  { collectionName: 'adminUsers', modelName: AdminUser.name, schema: AdminUserSchema },
  { collectionName: 'auditLogs', modelName: AuditLog.name, schema: AuditLogSchema },
  { collectionName: 'appConfig', modelName: AppConfig.name, schema: AppConfigSchema },
  {
    collectionName: 'courseCategories',
    modelName: CourseCategory.name,
    schema: CourseCategorySchema,
  },
  { collectionName: 'instructors', modelName: Instructor.name, schema: InstructorSchema },
  { collectionName: 'topics', modelName: Topic.name, schema: TopicSchema },
  { collectionName: 'authors', modelName: Author.name, schema: AuthorSchema },
  { collectionName: 'courses', modelName: Course.name, schema: CourseSchema },
  { collectionName: 'lessons', modelName: Lesson.name, schema: LessonSchema },
  { collectionName: 'articles', modelName: Article.name, schema: ArticleSchema },
  { collectionName: 'books', modelName: Book.name, schema: BookSchema },
  { collectionName: 'videos', modelName: Video.name, schema: VideoSchema },
  { collectionName: 'quotes', modelName: Quote.name, schema: QuoteSchema },
  { collectionName: 'words', modelName: Word.name, schema: WordSchema },
  { collectionName: 'webhookEvents', modelName: WebhookEvent.name, schema: WebhookEventSchema },
  { collectionName: 'enrollments', modelName: Enrollment.name, schema: EnrollmentSchema },
  {
    collectionName: 'lessonProgress',
    modelName: LessonProgress.name,
    schema: LessonProgressSchema,
  },
  {
    collectionName: 'contentVersions',
    modelName: ContentVersion.name,
    schema: ContentVersionSchema,
  },
  { collectionName: 'bookmarks', modelName: Bookmark.name, schema: BookmarkSchema },
  { collectionName: 'topicFollows', modelName: TopicFollow.name, schema: TopicFollowSchema },
  {
    collectionName: 'visionBoardItems',
    modelName: VisionBoardItem.name,
    schema: VisionBoardItemSchema,
  },
  { collectionName: 'dailyPlans', modelName: DailyPlan.name, schema: DailyPlanSchema },
  { collectionName: 'pointsLedger', modelName: PointsLedger.name, schema: PointsLedgerSchema },
  { collectionName: 'streakDays', modelName: StreakDay.name, schema: StreakDaySchema },
  { collectionName: 'quizzes', modelName: Quiz.name, schema: QuizSchema },
  {
    collectionName: 'practiceAttempts',
    modelName: PracticeAttempt.name,
    schema: PracticeAttemptSchema,
  },
  {
    collectionName: 'practiceSchedule',
    modelName: PracticeSchedule.name,
    schema: PracticeScheduleSchema,
  },
  { collectionName: 'rewards', modelName: Reward.name, schema: RewardSchema },
  {
    collectionName: 'rewardRedemptions',
    modelName: RewardRedemption.name,
    schema: RewardRedemptionSchema,
  },
  {
    collectionName: 'globalPracticeSchedules',
    modelName: GlobalPracticeSchedule.name,
    schema: GlobalPracticeScheduleSchema,
  },
  {
    collectionName: 'reflectionPrompts',
    modelName: ReflectionPrompt.name,
    schema: ReflectionPromptSchema,
  },
  { collectionName: 'achievements', modelName: Achievement.name, schema: AchievementSchema },
  {
    collectionName: 'userAchievements',
    modelName: UserAchievement.name,
    schema: UserAchievementSchema,
  },
  { collectionName: 'projects', modelName: Project.name, schema: ProjectSchema },
  { collectionName: 'notifications', modelName: Notification.name, schema: NotificationSchema },
  { collectionName: 'pushCampaigns', modelName: PushCampaign.name, schema: PushCampaignSchema },
];

export interface CreateIndexesOptions {
  uri?: string;
  dbName?: string;
  silent?: boolean;
}

export interface CollectionIndexSummary {
  collectionName: string;
  indexes: Array<{
    name?: string;
    key: Record<string, unknown>;
    unique?: boolean;
    sparse?: boolean;
  }>;
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Scrub any embedded MongoDB credentials if present in driver error strings
  return raw.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://***:***@');
}

function resolveMigrationConnectionParams(options?: CreateIndexesOptions): {
  uri: string;
  dbName: string;
} {
  const isProd = process.env['NODE_ENV'] === 'production' || process.env['APP_ENV'] === 'prod';

  const uri = (options?.uri ?? process.env['MONGODB_URI'] ?? '').trim();
  const dbName = (options?.dbName ?? process.env['MONGODB_DB_NAME'] ?? '').trim();

  if (isProd) {
    if (
      !uri ||
      (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) ||
      /(^|\/)sofe_dev(\?|$)/i.test(uri)
    ) {
      throw new Error(
        'MONGODB_URI must be explicitly configured with a non-dev URI in production.',
      );
    }
    if (!dbName || dbName === 'sofe_dev') {
      throw new Error('MONGODB_DB_NAME must be explicitly configured in production.');
    }
    return { uri, dbName };
  }

  return {
    uri: uri || 'mongodb://127.0.0.1:27017/sofe_dev',
    dbName: dbName || 'sofe_dev',
  };
}

export async function createAllIndexes(
  options?: CreateIndexesOptions,
): Promise<CollectionIndexSummary[]> {
  const { uri, dbName } = resolveMigrationConnectionParams(options);
  const log = options?.silent ? () => undefined : (...args: unknown[]) => console.log(...args);

  log(`Connecting to MongoDB (db: ${dbName})...`);
  const connection = await mongoose
    .createConnection(uri, {
      dbName,
      retryWrites: true,
    })
    .asPromise();

  const summaries: CollectionIndexSummary[] = [];

  try {
    log('Connected to MongoDB.');
    log('\nCreating/syncing indexes for all collections:');

    for (const def of DATABASE_INDEX_DEFINITIONS) {
      log(`\nEnsuring indexes on collection: ${def.collectionName}...`);
      const model = connection.models[def.modelName] || connection.model(def.modelName, def.schema);

      try {
        // createIndexes() is additive and idempotent; it never drops existing custom indexes.
        await model.createIndexes();
      } catch (err: unknown) {
        const safeMsg = sanitizeErrorMessage(err);
        throw new Error(
          `Failed to create indexes for collection "${def.collectionName}": ${safeMsg}`,
        );
      }

      const rawIndexes = await model.collection.indexes();
      const formatted = rawIndexes.map((idx) => ({
        name: idx.name,
        key: idx.key as Record<string, unknown>,
        unique: idx.unique,
        sparse: idx.sparse,
      }));
      summaries.push({
        collectionName: def.collectionName,
        indexes: formatted,
      });

      for (const idx of formatted) {
        log(
          `  - Index "${idx.name}":`,
          JSON.stringify(idx.key),
          idx.unique ? '[UNIQUE]' : '',
          idx.sparse ? '[SPARSE]' : '',
        );
      }
    }

    log('\nMigration complete: all indexes created successfully.');
    return summaries;
  } finally {
    await connection.close();
  }
}

if (require.main === module) {
  createAllIndexes().catch((err: unknown) => {
    console.error('Migration failed:', sanitizeErrorMessage(err));
    process.exit(1);
  });
}
