import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { CryptoModule } from './common/crypto/crypto.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AdminModule } from './admin/admin.module';
import { AdminTaxonomyModule } from './admin/taxonomy/admin-taxonomy.module';
import { AdminCoursesModule } from './admin/courses/admin-courses.module';
import { AdminLessonsModule } from './admin/lessons/admin-lessons.module';
import { AdminArticlesModule } from './admin/articles/admin-articles.module';
import { AdminBooksModule } from './admin/books/admin-books.module';
import { AdminVideosModule } from './admin/videos/admin-videos.module';
import { AdminPracticeModule } from './admin/practice/admin-practice.module';
import { ContentModule } from './content/content.module';
import { LearningModule } from './learning/learning.module';
import { HomeModule } from './home/home.module';
import { PointsModule } from './points/points.module';
import { PracticeModule } from './practice/practice.module';
import { RewardsModule } from './rewards/rewards.module';
import { AchievementsModule } from './achievements/achievements.module';
import { ProjectsModule } from './projects/projects.module';
import { NotificationsModule } from './notifications/notifications.module';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { UserRateLimitInterceptor } from './common/interceptors/user-rate-limit.interceptor';
import { TargetedThrottlerGuard } from './common/guards/targeted-throttler.guard';

@Module({
  imports: [
    AppConfigModule,
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 30 }]),
    DatabaseModule,
    CryptoModule,
    AuthModule,
    UsersModule,
    AdminModule,
    AdminTaxonomyModule,
    AdminCoursesModule,
    AdminLessonsModule,
    AdminArticlesModule,
    AdminBooksModule,
    AdminVideosModule,
    AdminPracticeModule,
    // Register LearningModule before ContentModule so static /courses/continue
    // matches before ContentModule's parameterized /courses/:slug route.
    LearningModule,
    ContentModule,
    HomeModule,
    PointsModule,
    PracticeModule,
    RewardsModule,
    AchievementsModule,
    ProjectsModule,
    NotificationsModule,
    HealthModule,
    MediaModule,
    WebhooksModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: TargetedThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: UserRateLimitInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
