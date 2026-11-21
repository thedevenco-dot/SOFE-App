import { Controller, Post, Body } from '@nestjs/common';
import { Auth, AdminAuth } from '../common/decorators';
import { CloudinaryService } from './cloudinary.service';
import { MuxService } from './mux.service';
import {
  UploadSignRequestDto,
  UploadSignResponseDto,
  VideoUploadRequestDto,
  VideoUploadResponseDto,
  uploadSignRequestSchema,
  videoUploadRequestSchema,
} from '@sofe/shared';
import { ZodValidationPipe } from '../common/pipes';

@Controller()
export class MediaController {
  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly muxService: MuxService,
  ) {}

  /**
   * Generates a signed direct-upload signature for Cloudinary.
   */
  @Post('uploads/sign')
  @Auth()
  signUpload(@Body(new ZodValidationPipe(uploadSignRequestSchema)) body: UploadSignRequestDto): {
    data: UploadSignResponseDto;
  } {
    const signed = this.cloudinaryService.signUpload(body.purpose);
    return { data: signed };
  }

  /**
   * Admin endpoint to create a Mux direct video upload URL.
   */
  @Post('admin/media/video-upload')
  @AdminAuth('course:write')
  async createVideoUpload(
    @Body(new ZodValidationPipe(videoUploadRequestSchema)) body: VideoUploadRequestDto,
  ): Promise<{ data: VideoUploadResponseDto }> {
    const upload = await this.muxService.createDirectUploadUrl(body.corsOrigin, body.passthrough);
    return { data: upload };
  }
}
