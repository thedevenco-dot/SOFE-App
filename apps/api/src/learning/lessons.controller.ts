import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  lessonProgressUpdateSchema,
  PlaybackTokenResponseDto,
  submitQuizAttemptSchema,
  type LessonProgressUpdate,
} from '@sofe/shared';
import { Auth, CurrentUser } from '../common/decorators';
import { RateLimit } from '../common/decorators/rate-limit.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { UserDocument } from '../database/schemas/user.schema';
import { LearningService } from './learning.service';

export const submitLessonQuizBodySchema = submitQuizAttemptSchema
  .extend({
    quizId: z.string().min(1).optional(),
  })
  .strict();

export type SubmitLessonQuizBodyDto = z.infer<typeof submitLessonQuizBodySchema>;

@ApiTags('Learner Lessons')
@Controller('lessons')
@Auth()
export class LessonsController {
  constructor(private readonly learningService: LearningService) {}

  @Get(':id')
  @ApiOperation({
    summary: 'Get lesson content and learner progress (requires enrollment or free preview)',
  })
  @ApiResponse({ status: 200, description: 'Lesson content and progress' })
  @ApiResponse({ status: 403, description: 'ENROLLMENT_REQUIRED' })
  async getLesson(@CurrentUser() user: UserDocument, @Param('id') lessonId: string) {
    const data = await this.learningService.getLesson(user._id.toString(), lessonId);
    return { data };
  }

  @Post(':id/playback-token')
  @ApiOperation({ summary: 'Generate a signed Mux playback token for a video lesson' })
  @ApiResponse({ status: 200, description: 'Signed playback token' })
  @ApiResponse({ status: 403, description: 'ENROLLMENT_REQUIRED' })
  async getPlaybackToken(
    @CurrentUser() user: UserDocument,
    @Param('id') lessonId: string,
  ): Promise<{ data: PlaybackTokenResponseDto }> {
    const data = await this.learningService.getPlaybackToken(user._id.toString(), lessonId);
    return { data };
  }

  @Post(':id/progress')
  @ApiOperation({ summary: 'Track lesson progress, update watched seconds and completion' })
  @ApiResponse({ status: 200, description: 'Updated progress and course completion status' })
  async updateProgress(
    @CurrentUser() user: UserDocument,
    @Param('id') lessonId: string,
    @Body(new ZodValidationPipe(lessonProgressUpdateSchema)) body: LessonProgressUpdate,
  ) {
    const data = await this.learningService.updateProgress(user._id.toString(), lessonId, body);
    return { data };
  }

  @RateLimit({ limit: 15, ttl: 60_000, userScoped: true, ipLimit: 60 })
  @Post(':id/quiz/submit')
  @ApiOperation({ summary: 'Submit quiz answers for server-side grading on a quiz lesson' })
  @ApiResponse({ status: 200, description: 'Graded quiz attempt and updated lesson progress' })
  async submitQuiz(
    @CurrentUser() user: UserDocument,
    @Param('id') lessonId: string,
    @Body(new ZodValidationPipe(submitLessonQuizBodySchema)) body: SubmitLessonQuizBodyDto,
    @Query('tz') tz?: string,
  ) {
    const data = await this.learningService.submitLessonQuiz(
      user._id.toString(),
      lessonId,
      body,
      tz,
    );
    return { data };
  }
}
