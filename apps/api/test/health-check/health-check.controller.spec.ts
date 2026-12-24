import { errorWith } from '../helpers/error-with';
import { ErrorCode } from '@repo/backend/errors';
import { HealthCheckController } from '../../src/health-check/health-check.controller';
import { HealthCheckService } from '../../src/health-check/health-check.service';

describe('HealthCheckController', () => {
  let controller: HealthCheckController;
  let service: { getStatus: jest.Mock };

  beforeEach(() => {
    service = { getStatus: jest.fn() };
    controller = new HealthCheckController(
      service as unknown as HealthCheckService,
    );
  });

  it('returns the status object when both services are running', async () => {
    service.getStatus.mockResolvedValue({
      postgres: 'running',
      redis: 'running',
    });

    await expect(controller.getStatus()).resolves.toEqual({
      postgres: 'running',
      redis: 'running',
    });
  });

  it('responds 503 when postgres is down', async () => {
    service.getStatus.mockResolvedValue({ postgres: 'down', redis: 'running' });

    await expect(controller.getStatus()).rejects.toThrow(
      errorWith(ErrorCode.SERVICE_UNAVAILABLE),
    );
  });

  it('responds 503 when redis is down', async () => {
    service.getStatus.mockResolvedValue({ postgres: 'running', redis: 'down' });

    await expect(controller.getStatus()).rejects.toThrow(
      errorWith(ErrorCode.SERVICE_UNAVAILABLE),
    );
  });

  it('stays healthy when only the ledger is down', async () => {
    const status = { postgres: 'running', redis: 'running', ledger: 'down' };
    service.getStatus.mockResolvedValue(status);

    await expect(controller.getStatus()).resolves.toEqual(status);
  });
});
