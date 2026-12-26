import { ErrorCode } from '@repo/backend/errors';
import { PurchaseStatus } from '../../../../src/purchases/prisma/generated/client';
import type { CoursesFacade } from '../../../../src/courses/courses.facade';
import type { AccountEmailsService } from '../../../../src/email/account-emails.service';
import type { OutboxService } from '../../../../src/events/outbox.service';
import type { IamFacade } from '../../../../src/iam/iam.facade';
import type { PurchasesService } from '../../../../src/purchases/modules/purchase/purchases.service';
import type { RefundsRepository } from '../../../../src/purchases/modules/refunds/refunds.repository';
import { RefundsService } from '../../../../src/purchases/modules/refunds/refunds.service';
import { errorWith } from '../../../helpers/error-with';

describe('RefundsService', () => {
  const repository = {
    create: jest.fn(),
    findById: jest.fn(),
    findMany: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
  };
  const purchases = { findOfStudent: jest.fn(), describeForStaff: jest.fn() };
  const courses = { findProgressPercent: jest.fn() };
  const iam = { findContact: jest.fn() };
  const emails = { sendRefundRejected: jest.fn() };
  const outbox = { deliverNow: jest.fn() };
  const service = new RefundsService(
    repository as unknown as RefundsRepository,
    purchases as unknown as PurchasesService,
    courses as unknown as CoursesFacade,
    iam as unknown as IamFacade,
    emails as unknown as AccountEmailsService,
    outbox as unknown as OutboxService,
  );

  const purchase = {
    id: 'purchase-1',
    student_id: 'user-1',
    course_id: 'course-1',
    course_title: 'Algebra',
    status: PurchaseStatus.completed,
    price_cents: 100,
  };
  const request = { id: 'request-1', purchase };
  const described = { ...purchase, student: { id: 'user-1', name: 'Sara' } };
  const contact = { name: 'Sara', email: 'sara@courses.test' };

  beforeEach(() => {
    jest.resetAllMocks();
    purchases.findOfStudent.mockResolvedValue(purchase);
    repository.findById.mockResolvedValue(request);
    repository.findMany.mockResolvedValue({ items: [request], total: 1 });
    purchases.describeForStaff.mockResolvedValue([described]);
    iam.findContact.mockResolvedValue(contact);
    courses.findProgressPercent.mockResolvedValue(30);
  });

  const ask = () => service.create('user-1', 'purchase-1', 'why');

  it('creates a request for a completed, paid purchase', async () => {
    await ask();

    expect(repository.create).toHaveBeenCalledWith(purchase, 'why');
  });

  it.each([
    { status: PurchaseStatus.pending },
    { status: PurchaseStatus.refunded },
    { price_cents: 0 },
  ])('refuses one for %j', async (change) => {
    purchases.findOfStudent.mockResolvedValue({ ...purchase, ...change });

    await expect(ask()).rejects.toThrow(
      errorWith(ErrorCode.REFUND_NOT_ALLOWED),
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('describes the purchase and counts the progress', async () => {
    await expect(service.list({ page: 1, limit: 20 })).resolves.toMatchObject({
      data: [{ id: 'request-1', purchase: described }],
      meta: { total: 1 },
    });
    await expect(service.findDetails('request-1')).resolves.toMatchObject({
      purchase: described,
      progress_percent: 30,
    });
    expect(courses.findProgressPercent).toHaveBeenCalledWith(
      'user-1',
      'course-1',
    );
  });

  it('approves and waits for the access to end', async () => {
    repository.approve.mockResolvedValue(['event-1']);

    await service.approve('request-1', 'admin');

    expect(repository.approve).toHaveBeenCalledWith(request, 'admin');
    expect(outbox.deliverNow).toHaveBeenCalledWith(['event-1']);
  });

  it('rejects and emails the reason', async () => {
    await service.reject('request-1', 'admin', 'no', 'ar');

    expect(repository.reject).toHaveBeenCalledWith('request-1', 'admin', 'no');
    expect(emails.sendRefundRejected).toHaveBeenCalledWith(
      contact,
      { courseTitle: 'Algebra', reason: 'no' },
      'ar',
    );
  });

  it('emails nobody for a deleted account', async () => {
    iam.findContact.mockResolvedValue(null);

    await service.reject('request-1', 'admin', 'no', 'en');

    expect(emails.sendRefundRejected).not.toHaveBeenCalled();
  });

  it.each([
    () => service.findDetails('x'),
    () => service.approve('x', 'admin'),
    () => service.reject('x', 'admin', 'no', 'en'),
  ])('throws for an unknown request', async (act) => {
    repository.findById.mockResolvedValue(null);

    await expect(act()).rejects.toThrow(
      errorWith(ErrorCode.REFUND_REQUEST_NOT_FOUND),
    );
  });
});
