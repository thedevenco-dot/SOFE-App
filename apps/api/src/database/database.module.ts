import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { isPlaceholderOrDevSecret, isProductionRuntime } from '../config/runtime-env';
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
  ContentVersion,
  ContentVersionSchema,
  Bookmark,
  BookmarkSchema,
  TopicFollow,
  TopicFollowSchema,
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
} from './schemas';

export function resolveMongoConnectionOptions(config: ConfigService) {
  const isProd = isProductionRuntime(config);
  const configuredUri = config.get<string>('MONGODB_URI')?.trim();
  const configuredDbName = config.get<string>('MONGODB_DB_NAME')?.trim();

  if (isProd) {
    if (
      !configuredUri ||
      isPlaceholderOrDevSecret(configuredUri) ||
      (!configuredUri.startsWith('mongodb://') && !configuredUri.startsWith('mongodb+srv://')) ||
      /(^|\/)sofe_dev(\?|$)/i.test(configuredUri)
    ) {
      throw new Error(
        'MONGODB_URI must be explicitly configured with a non-dev URI in production.',
      );
    }
    if (
      !configuredDbName ||
      configuredDbName === 'sofe_dev' ||
      isPlaceholderOrDevSecret(configuredDbName)
    ) {
      throw new Error('MONGODB_DB_NAME must be explicitly configured for production.');
    }
  }

  return {
    uri: configuredUri || 'mongodb://127.0.0.1:27017/sofe_dev',
    dbName: configuredDbName || 'sofe_dev',
    maxPoolSize: 20,
    retryWrites: true,
  };
}

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => resolveMongoConnectionOptions(config),
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: AdminUser.name, schema: AdminUserSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
      { name: AppConfig.name, schema: AppConfigSchema },
      { name: CourseCategory.name, schema: CourseCategorySchema },
      { name: Instructor.name, schema: InstructorSchema },
      { name: Topic.name, schema: TopicSchema },
      { name: Author.name, schema: AuthorSchema },
      { name: Course.name, schema: CourseSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: Article.name, schema: ArticleSchema },
      { name: Book.name, schema: BookSchema },
      { name: Video.name, schema: VideoSchema },
      { name: Quote.name, schema: QuoteSchema },
      { name: Word.name, schema: WordSchema },
      { name: WebhookEvent.name, schema: WebhookEventSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: ContentVersion.name, schema: ContentVersionSchema },
      { name: Bookmark.name, schema: BookmarkSchema },
      { name: TopicFollow.name, schema: TopicFollowSchema },
      { name: Achievement.name, schema: AchievementSchema },
      { name: UserAchievement.name, schema: UserAchievementSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: PushCampaign.name, schema: PushCampaignSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
