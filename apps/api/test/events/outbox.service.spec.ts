import { Logger } from '@nestjs/common';
import type { OutboxRepository } from '../../src/events/outbox.repository';
import type { OutboxEvent } from '../../src/events/outbox.types';
import type { Queue } from 'bullmq';
import { OutboxService } from '../../src/events/outbox.service';

const CREATED_AT = new Date('2026-08-01T00:00:00.000Z');

const event = (id: string, name = 'files.linked'): OutboxEvent => ({
  id,
  name,
  payload: { file_ids: [id] },
  created_at: CREATED_AT,
  processed_at: null,
});

const outbox = () => ({
  findWaiting: jest.fn().mockResolvedValue([]),
  findWaitingByIds: jest.fn().mockResolvedValue([]),
  markProcessed: jest.fn().mockResolvedValue(undefined),
  countWaiting: jest.fn().mockResolvedValue(0),
});

describe('OutboxService', () => {
  let queue: { add: jest.Mock };
  let repository: ReturnType<typeof outbox>;
  let service: OutboxService;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    queue = { add: jest.fn().mockResolvedValue({}) };
    repository = outbox();
    service = new OutboxService(queue as unknown as Queue);
    service.addSource(repository as unknown as OutboxRepository);
  });

  afterEach(() => jest.restoreAllMocks());

  it('delivers, then counts the events of one kind saved before it', async () => {
    repository.countWaiting.mockResolvedValue(2);
    const before = Date.now();

    await expect(service.processAndCount('files.')).resolves.toBe(2);

    const [prefix, savedBefore] = repository.countWaiting.mock.calls[0] as [
      string,
      Date,
    ];
    expect(prefix).toBe('files.');
    expect(savedBefore.getTime()).toBeGreaterThanOrEqual(before);
    expect(repository.findWaiting).toHaveBeenCalled();
  });

  it('queues a delivery that is retried', () => {
    service.deliver();

    expect(queue.add).toHaveBeenCalledWith(
      'deliver',
      null,
      expect.objectContaining({ attempts: 4 }),
    );
  });

  it('does not fail the caller when Redis is down', async () => {
    queue.add.mockRejectedValue(new Error('redis down'));

    expect(() => service.deliver()).not.toThrow();
    await Promise.resolve();
  });

  it('gives an event to every handler of its name, then marks it', async () => {
    const first = jest.fn().mockResolvedValue(undefined);
    const second = jest.fn().mockResolvedValue(undefined);
    const other = jest.fn();
    service.on('files.linked', first);
    service.on('files.linked', second);
    service.on('files.released', other);
    repository.findWaiting.mockResolvedValueOnce([event('e1')]);

    await expect(service.processWaiting()).resolves.toBe(0);
    expect(first).toHaveBeenCalledWith({ file_ids: ['e1'] }, CREATED_AT);
    expect(second).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
    expect(repository.markProcessed).toHaveBeenCalledWith('e1');
  });

  it('reads the outbox of every module, and marks each event in its own', async () => {
    const other = outbox();
    service.addSource(other as unknown as OutboxRepository);
    repository.findWaiting.mockResolvedValueOnce([event('e1')]);
    other.findWaiting.mockResolvedValueOnce([event('e2')]);
    repository.countWaiting.mockResolvedValue(1);
    other.countWaiting.mockResolvedValue(2);

    await expect(service.processAndCount('files.')).resolves.toBe(3);
    expect(repository.markProcessed.mock.calls).toEqual([['e1']]);
    expect(other.markProcessed.mock.calls).toEqual([['e2']]);

    other.findWaitingByIds.mockResolvedValueOnce([event('e3')]);
    await service.deliverNow(['e3']);
    expect(other.markProcessed).toHaveBeenLastCalledWith('e3');
  });

  it('delivers the events of the other modules when one database is down', async () => {
    const other = outbox();
    service.addSource(other as unknown as OutboxRepository);
    repository.findWaiting.mockRejectedValue(new Error('down'));
    repository.findWaitingByIds.mockRejectedValue(new Error('down'));
    other.findWaiting.mockResolvedValueOnce([event('e1')]);
    other.findWaitingByIds.mockResolvedValueOnce([event('e2')]);

    await expect(service.processWaiting()).resolves.toBe(1);
    await service.deliverNow(['e2']);
    expect(other.markProcessed.mock.calls).toEqual([['e1'], ['e2']]);
    expect(queue.add).toHaveBeenCalledTimes(1);
  });

  it('marks an event nobody listens to', async () => {
    repository.findWaiting.mockResolvedValueOnce([event('e1')]);

    await service.processWaiting();

    expect(repository.markProcessed).toHaveBeenCalledWith('e1');
  });

  it('leaves a failed event waiting and carries on after it', async () => {
    service.on('files.linked', ({ file_ids }) =>
      file_ids[0] === 'e1'
        ? Promise.reject(new Error('no'))
        : Promise.resolve(),
    );
    repository.findWaiting.mockResolvedValueOnce([event('e1'), event('e2')]);

    await expect(service.processWaiting()).resolves.toBe(1);
    expect(repository.markProcessed.mock.calls).toEqual([['e2']]);
    expect(repository.findWaiting).toHaveBeenLastCalledWith({
      take: 100,
      skip: 1,
    });
  });

  it('delivers the named events at once, and nothing else', async () => {
    const handler = jest.fn().mockResolvedValue(undefined);
    service.on('files.linked', handler);
    repository.findWaitingByIds.mockResolvedValueOnce([event('e1')]);

    await service.deliverNow(['e1']);

    expect(repository.findWaitingByIds).toHaveBeenCalledWith(['e1']);
    expect(repository.findWaiting).not.toHaveBeenCalled();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a handler failed',
      () => {
        service.on('files.linked', () => Promise.reject(new Error('no')));
        repository.findWaitingByIds.mockResolvedValueOnce([event('e1')]);
      },
    ],
    [
      'the events could not be read',
      () => repository.findWaitingByIds.mockRejectedValue(new Error('down')),
    ],
  ])('leaves it to the queue when %s', async (_, arrange) => {
    arrange();

    await expect(service.deliverNow(['e1'])).resolves.toBeUndefined();
    expect(queue.add).toHaveBeenCalled();
  });
});
