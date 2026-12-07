import { ServiceUnavailableException } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let service: HealthService;
  let mockConnection: {
    readyState: number;
    db: { admin: jest.Mock };
  };
  let mockPing: jest.Mock;

  beforeEach(async () => {
    mockPing = jest.fn().mockResolvedValue({ ok: 1 });
    mockConnection = {
      readyState: 1,
      db: {
        admin: jest.fn().mockReturnValue({ ping: mockPing }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  it('should return health status ok in standard envelope', () => {
    const result = controller.check();
    expect(result).toHaveProperty('data');
    expect(result.data.status).toBe('ok');
    expect(typeof result.data.timestamp).toBe('string');
    expect(typeof result.data.uptime).toBe('number');
  });

  it('should return readiness ok when MongoDB connection is ready and ping succeeds', async () => {
    const result = await controller.checkReadiness();
    expect(result.data.status).toBe('ok');
    expect(result.data.database).toBe('up');
    expect(typeof result.data.timestamp).toBe('string');
    expect(mockPing).toHaveBeenCalledTimes(1);
  });

  it('should throw ServiceUnavailableException without exposing secrets when DB is disconnected', async () => {
    mockConnection.readyState = 0;

    await expect(controller.checkReadiness()).rejects.toThrow(ServiceUnavailableException);
  });

  it('should throw ServiceUnavailableException without exposing secrets when DB ping fails', async () => {
    mockPing.mockRejectedValueOnce(new Error('mongodb://secret:pass@internal:27017 timed out'));

    try {
      await controller.checkReadiness();
      fail('Expected ServiceUnavailableException');
    } catch (err) {
      expect(err).toBeInstanceOf(ServiceUnavailableException);
      const response = (err as ServiceUnavailableException).getResponse();
      expect(JSON.stringify(response)).not.toContain('mongodb://');
      expect(JSON.stringify(response)).not.toContain('secret:pass');
    }
  });
});
