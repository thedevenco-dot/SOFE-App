import {
  Controller,
  Post,
  Headers,
  Body,
  Req,
  RawBodyRequest,
  UnauthorizedException,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Public } from '../common/decorators';
import { MuxService } from '../media/mux.service';
import {
  WebhookEvent,
  WebhookEventDocument,
  Lesson,
  LessonDocument,
  Video,
  VideoDocument,
} from '../database/schemas';

@Controller('webhooks')
export class MuxWebhookController {
  private readonly logger = new Logger(MuxWebhookController.name);

  constructor(
    private readonly muxService: MuxService,
    @InjectModel(WebhookEvent.name) private readonly webhookEventModel: Model<WebhookEventDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(Video.name) private readonly videoModel: Model<VideoDocument>,
  ) {}

  @Post('mux')
  @Public()
  @HttpCode(HttpStatus.OK)
  async handleMuxWebhook(
    @Headers('mux-signature') signature: string,
    @Body() payload: Record<string, unknown>,
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: boolean; duplicate?: boolean }> {
    const rawBody = req?.rawBody;
    if (!rawBody || rawBody.length === 0) {
      this.logger.warn('Rejected Mux webhook: raw request body is unavailable');
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Raw webhook payload is required for signature verification',
      });
    }

    // 1. Cryptographic signature check against unparsed raw request bytes
    const isValid = this.muxService.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      this.logger.warn('Rejected Mux webhook: invalid or missing cryptographic signature');
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Invalid Mux webhook signature',
      });
    }

    const eventId = payload?.['id'] as string | undefined;
    const eventType = payload?.['type'] as string | undefined;

    if (!eventId || !eventType) {
      return { received: true };
    }

    // 2. Idempotency check & atomic claim via webhookEvents collection unique index (provider, eventId)
    const existing = await this.webhookEventModel.findOne({
      provider: 'mux',
      eventId,
    });

    if (existing && (existing.status === 'processed' || existing.status === 'received')) {
      this.logger.log(`Ignoring duplicate Mux event ${eventId} (${eventType})`);
      return { received: true, duplicate: true };
    }

    let webhookEvent: WebhookEventDocument;
    if (existing) {
      existing.status = 'received';
      existing.error = undefined;
      await existing.save();
      webhookEvent = existing;
    } else {
      webhookEvent = new this.webhookEventModel({
        provider: 'mux',
        eventId,
        type: eventType,
        payload,
        status: 'received',
      });
      try {
        await webhookEvent.save();
      } catch (insertErr: unknown) {
        if ((insertErr as { code?: number })?.code === 11000) {
          this.logger.log(`Concurrent duplicate Mux event ${eventId} (${eventType}) ignored`);
          return { received: true, duplicate: true };
        }
        throw insertErr;
      }
    }

    const eventData = payload['data'] as
      { id?: string; playback_ids?: Array<{ id: string }>; duration?: number } | undefined;

    try {
      // 3. Dispatch specific event handlers
      if (eventType === 'video.asset.ready') {
        const assetId = eventData?.id;
        const playbackId = eventData?.playback_ids?.[0]?.id;
        const durationSec = Math.round(eventData?.duration || 0);

        if (assetId) {
          // Update any lessons referencing this asset
          await this.lessonModel.updateMany(
            { 'video.mux.assetId': assetId },
            {
              $set: {
                'video.mux.status': 'ready',
                ...(playbackId && { 'video.mux.playbackId': playbackId }),
                ...(durationSec > 0 && { durationSec }),
              },
            },
          );

          // Update any standalone videos referencing this asset
          await this.videoModel.updateMany(
            { 'mux.assetId': assetId },
            {
              $set: {
                'mux.status': 'ready',
                ...(playbackId && { 'mux.playbackId': playbackId }),
                ...(durationSec > 0 && { durationSec }),
              },
            },
          );
        }
      } else if (eventType === 'video.asset.errored') {
        const assetId = eventData?.id;
        if (assetId) {
          await this.lessonModel.updateMany(
            { 'video.mux.assetId': assetId },
            { $set: { 'video.mux.status': 'errored' } },
          );
          await this.videoModel.updateMany(
            { 'mux.assetId': assetId },
            { $set: { 'mux.status': 'errored' } },
          );
        }
      }

      webhookEvent.status = 'processed';
      webhookEvent.processedAt = new Date();
      await webhookEvent.save();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      this.logger.error(`Error processing Mux webhook event ${eventId}`, err);
      webhookEvent.status = 'failed';
      webhookEvent.error = errorMessage;
      await webhookEvent.save();
      throw err;
    }

    return { received: true };
  }
}
