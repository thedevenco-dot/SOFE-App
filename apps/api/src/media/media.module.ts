import { Module } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';
import { MuxService } from './mux.service';
import { MediaController } from './media.controller';

@Module({
  controllers: [MediaController],
  providers: [CloudinaryService, MuxService],
  exports: [CloudinaryService, MuxService],
})
export class MediaModule {}
