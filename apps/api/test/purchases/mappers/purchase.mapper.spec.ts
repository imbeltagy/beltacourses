import { PurchaseMapper } from '../../../src/purchases/mappers/purchase.mapper';
import { RefundRequestMapper } from '../../../src/purchases/mappers/refund-request.mapper';
import type { RefundRequestDetails } from '../../../src/purchases/modules/refunds/refunds.service';
import type { PurchaseWithRequests } from '../../../src/purchases/types/purchases.types';

const purchase = {
  id: 'purchase-1',
  number: 7,
  course_id: 'course-1',
  status: 'completed',
  price_cents: 100,
  platform_cents: 20,
  student_id: 'user-1',
  refund_requests: [{ id: 'request-1', reason: 'why', decided_by: 'admin' }],
} as unknown as PurchaseWithRequests;

const student = { id: 'user-1', name: 'Sara' };

describe('PurchaseMapper', () => {
  it('keeps the split and the admin from the student', () => {
    const dto = PurchaseMapper.toDetailsDto(purchase);

    expect(dto).toMatchObject({ id: 'purchase-1', number: 7 });
    expect(dto).not.toHaveProperty('platform_cents');
    expect(dto).not.toHaveProperty('student_id');
    expect(dto.refund_requests[0]).not.toHaveProperty('decided_by');
  });

  it('gives staff the split and the student', () => {
    expect(
      PurchaseMapper.toStaffDetailsDto({ ...purchase, student }),
    ).toMatchObject({ platform_cents: 20, student });
  });

  it('says there is no pending purchase with null', () => {
    expect(PurchaseMapper.toPendingDto(null)).toEqual({ purchase: null });
  });

  it('gives the decision its purchase, split and progress', () => {
    const request = {
      id: 'request-1',
      purchase,
      student,
      progress_percent: 30,
    } as unknown as RefundRequestDetails;

    expect(RefundRequestMapper.toDetailsDto(request)).toMatchObject({
      progress_percent: 30,
      student,
      purchase: { platform_cents: 20, student },
    });
  });
});
