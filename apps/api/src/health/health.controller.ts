import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { HealthService, HealthStatus, ReadinessStatus } from './health.service';
import { ApiSuccessEnvelope } from '@sofe/shared';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'API service liveness check' })
  @ApiResponse({
    status: 200,
    description: 'Service is operational',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
            timestamp: { type: 'string', example: '2026-10-29T10:00:00.000Z' },
            uptime: { type: 'number', example: 120 },
          },
        },
      },
    },
  })
  check(): ApiSuccessEnvelope<HealthStatus> {
    return this.healthService.check();
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'API service readiness check including database connectivity' })
  @ApiResponse({
    status: 200,
    description: 'Service and database are ready',
  })
  @ApiResponse({
    status: 503,
    description: 'Service dependencies are not ready',
  })
  async checkReadiness(): Promise<ApiSuccessEnvelope<ReadinessStatus>> {
    return this.healthService.checkReadiness();
  }
}
