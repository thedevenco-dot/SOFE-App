import { Injectable, Logger, Optional, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ApiSuccessEnvelope } from '@sofe/shared';

export interface HealthStatus {
  status: 'ok';
  timestamp: string;
  uptime: number;
}

export interface ReadinessStatus {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(@Optional() @InjectConnection() private readonly connection?: Connection) {}

  check(): ApiSuccessEnvelope<HealthStatus> {
    return {
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
      },
    };
  }

  async checkReadiness(): Promise<ApiSuccessEnvelope<ReadinessStatus>> {
    if (!this.connection || this.connection.readyState !== 1 || !this.connection.db) {
      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connection is not ready',
      });
    }

    try {
      await this.connection.db.admin().ping();
    } catch (err) {
      this.logger.warn(`Readiness check ping failed: ${(err as Error).message}`);
      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database readiness check failed',
      });
    }

    return {
      data: {
        status: 'ok',
        database: 'up',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
