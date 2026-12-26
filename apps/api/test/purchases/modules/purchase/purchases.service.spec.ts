import { AppException, ErrorCode } from '@repo/backend/errors';
import { CourseStatus } from '../../../../src/courses/prisma/generated/enums';
import {
  PurchaseStatus,
  SellerType,
} from '../../../../src/purchases/prisma/generated/client';
import type { AcademiesFacade } from '../../../../src/iam/academies.facade';
import type { CoursesFacade } from '../../../../src/courses/courses.facade';
import type { OutboxService } from '../../../../src/events/outbox.service';
import type { IamFacade } from '../../../../src/iam/iam.facade';
import type { PlatformFeesService } from '../../../../src/purchases/modules/platform-fees/platform-fees.service';
import type { PurchasesRepository } from '../../../../src/purchases/modules/purchase/purchases.repository';
import { PurchasesService } from '../../../../src/purchases/modules/purchase/purchases.service';
import { errorWith } from '../../../helpers/error-with';

describe('PurchasesService', () => {
  const repository = {
    findHeld: jest.fn(),
    create: jest.fn(),
    removePending: jest.fn(),
    complete: jest.fn(),
    findOfStudent: jest.fn(),
    findById: jest.fn(),
    findMany: jest.fn(),
  };
  const courses = {
    findSaleFacts: jest.fn(),
    isPublished: jest.fn(),
    loadSold: jest.fn(),
  };
  const sold = { thumbnail: null, author: null, academy: null };
  const academies = { findProfitShare: jest.fn() };
  const fees = { find: jest.fn() };
  const iam = { findUserNames: jest.fn() };
  const outbox = { deliverNow: jest.fn() };
  const service = new PurchasesService(
    repository as unknown as PurchasesRepository,
    courses as unknown as CoursesFacade,
    academies as unknown as AcademiesFacade,
    fees as unknown as PlatformFeesService,
    iam as unknown as IamFacade,
    outbox as unknown as OutboxService,
  );

  const facts = {
    title: 'Algebra',
    status: CourseStatus.published,
    price_cents: 2000,
    author_id: 'teacher',
    academy_id: 'academy-1',
    can_watch: false,
  };
  const purchase = {
    id: 'purchase-1',
    student_id: 'user-1',
    status: PurchaseStatus.pending,
    price_cents: 2000,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findHeld.mockResolvedValue(null);
    repository.create.mockResolvedValue({ purchase, created: true });
    repository.complete.mockResolvedValue({
      purchase: { ...purchase, status: PurchaseStatus.completed },
      eventIds: ['event-1'],
    });
    courses.findSaleFacts.mockResolvedValue(facts);
    courses.isPublished.mockResolvedValue(true);
    courses.loadSold.mockResolvedValue(() => sold);
    academies.findProfitShare.mockResolvedValue(50);
    fees.find.mockResolvedValue({
      [SellerType.teacher]: 10,
      [SellerType.academy]: 20,
    });
    iam.findUserNames.mockResolvedValue([{ id: 'user-1', name: 'Sara' }]);
  });

  const buy = () => service.buy('user-1', 'course-1');

  it('stores the price and the split of the academy', async () => {
    await expect(buy()).resolves.toEqual(purchase);

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        price_cents: 2000,
        platform_fee_percent: 20,
        teacher_share_percent: 50,
        platform_cents: 400,
        teacher_cents: 800,
        academy_cents: 800,
        course_title: 'Algebra',
        expires_at: expect.any(Date) as Date,
      }),
    );
  });

  it("uses the teacher fee for a teacher's own course", async () => {
    courses.findSaleFacts.mockResolvedValue({ ...facts, academy_id: null });

    await buy();

    expect(academies.findProfitShare).not.toHaveBeenCalled();
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        platform_cents: 200,
        teacher_cents: 1800,
        academy_cents: 0,
        teacher_share_percent: null,
      }),
    );
  });

  it('gives the open pending purchase without pricing again', async () => {
    repository.findHeld.mockResolvedValue(purchase);

    await expect(buy()).resolves.toEqual(purchase);
    expect(courses.findSaleFacts).not.toHaveBeenCalled();
  });

  it.each([
    [{ can_watch: true }, ErrorCode.COURSE_ALREADY_OWNED],
    [{ status: CourseStatus.draft }, ErrorCode.COURSE_NOT_FOR_SALE],
    [{ status: CourseStatus.closed }, ErrorCode.COURSE_NOT_FOR_SALE],
  ])('refuses %j', async (change, error) => {
    courses.findSaleFacts.mockResolvedValue({ ...facts, ...change });

    await expect(buy()).rejects.toThrow(errorWith(error));
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('refuses a course already bought', async () => {
    repository.findHeld.mockResolvedValue({
      ...purchase,
      status: PurchaseStatus.completed,
    });

    await expect(buy()).rejects.toThrow(
      errorWith(ErrorCode.COURSE_ALREADY_OWNED),
    );
  });

  it('removes a purchase whose course left the catalogue meanwhile', async () => {
    courses.isPublished.mockResolvedValue(false);

    await expect(buy()).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOR_SALE),
    );
    expect(repository.removePending).toHaveBeenCalledWith('purchase-1');
  });

  it('removes the purchase when the course keeps being changed', async () => {
    courses.isPublished.mockRejectedValue(
      new AppException(ErrorCode.COURSE_STATUS_CONFLICT),
    );

    await expect(buy()).rejects.toThrow(
      errorWith(ErrorCode.COURSE_STATUS_CONFLICT),
    );
    expect(repository.removePending).toHaveBeenCalledWith('purchase-1');
  });

  it('leaves the purchase of another request alone', async () => {
    repository.create.mockResolvedValue({ purchase, created: false });

    await buy();

    expect(courses.isPublished).not.toHaveBeenCalled();
  });

  it('completes a free course at once and waits for the access', async () => {
    repository.create.mockResolvedValue({
      purchase: { ...purchase, price_cents: 0 },
      created: true,
    });

    await expect(buy()).resolves.toMatchObject({ status: 'completed' });
    expect(repository.complete).toHaveBeenCalledWith('purchase-1');
    expect(outbox.deliverNow).toHaveBeenCalledWith(['event-1']);
  });

  describe('a confirmation replayed after a refund', () => {
    beforeEach(() => {
      repository.complete.mockResolvedValue({
        purchase: { ...purchase, status: PurchaseStatus.refunded },
        eventIds: [],
      });
      repository.findOfStudent.mockResolvedValue(purchase);
    });

    it('changes nothing for the payment', async () => {
      await expect(service.confirmPayment('purchase-1')).resolves.toMatchObject(
        { status: 'refunded' },
      );
    });

    it('is a conflict for the buyer', async () => {
      await expect(service.complete('user-1', 'purchase-1')).rejects.toThrow(
        errorWith(ErrorCode.PURCHASE_STATUS_CONFLICT),
      );
    });
  });

  it("completes nobody else's purchase", async () => {
    await expect(service.complete('user-2', 'purchase-1')).rejects.toThrow(
      errorWith(ErrorCode.PURCHASE_NOT_FOUND),
    );
    expect(repository.complete).not.toHaveBeenCalled();
  });

  it('gives only a pending purchase as pending', async () => {
    repository.findHeld.mockResolvedValue(purchase);
    await expect(service.findPending('user-1', 'c')).resolves.toEqual(purchase);

    repository.findHeld.mockResolvedValue({
      ...purchase,
      status: PurchaseStatus.completed,
    });
    await expect(service.findPending('user-1', 'c')).resolves.toBeNull();
  });

  it.each([
    ['of the student', () => service.findOfStudent('user-1', 'x')],
    ['for staff', () => service.findForStaff('x')],
  ])('throws for an unknown purchase %s', async (_, find) => {
    await expect(find()).rejects.toThrow(
      errorWith(ErrorCode.PURCHASE_NOT_FOUND),
    );
  });

  it('gives the buyer what was sold with the purchase', async () => {
    repository.findOfStudent.mockResolvedValue(purchase);

    await expect(service.findDetails('user-1', 'purchase-1')).resolves.toEqual({
      ...purchase,
      ...sold,
    });
    expect(courses.loadSold).toHaveBeenCalledWith([purchase]);
  });

  it('pages both lists, and names the students for staff', async () => {
    repository.findMany.mockResolvedValue({ items: [purchase], total: 1 });
    repository.findById.mockResolvedValue(purchase);
    const query = { page: 1, limit: 20 };
    const student = { id: 'user-1', name: 'Sara' };

    await expect(service.listOfStudent('user-1', query)).resolves.toEqual({
      data: [{ ...purchase, ...sold }],
      meta: { total: 1, page: 1, limit: 20 },
    });
    await expect(service.list(query)).resolves.toMatchObject({
      data: [{ ...purchase, ...sold, student }],
    });
    await expect(service.findForStaff('purchase-1')).resolves.toMatchObject({
      ...sold,
      student,
    });
  });

  it('shows staff a purchase of a deleted account without a name', async () => {
    iam.findUserNames.mockResolvedValue([]);
    repository.findById.mockResolvedValue(purchase);

    await expect(service.findForStaff('purchase-1')).resolves.toMatchObject({
      student: { id: 'user-1', name: null },
    });
  });
});
