import { PurchaseMapper } from '../../../src/purchases/mappers/purchase.mapper';
import { RefundRequestMapper } from '../../../src/purchases/mappers/refund-request.mapper';
import type {
  MyPurchase,
  StaffRefundRequestDetails,
} from '../../../src/purchases/types/purchases.types';

const purchase = {
  id: 'purchase-1',
  number: 7,
  course_id: 'course-1',
  status: 'completed',
  price_cents: 100,
  platform_cents: 20,
  student_id: 'user-1',
  thumbnail: { id: 'file-1', url: 'url', key: 'secret' },
  author: { id: 'user-2', name: 'Omar' },
  academy: null,
  refund_requests: [
    { id: 'request-1', status: 'rejected', reason: 'why', decided_by: 'admin' },
  ],
} as unknown as MyPurchase;

const student = { id: 'user-1', name: 'Sara' };

describe('PurchaseMapper', () => {
  it('keeps the split and the admin from the student', () => {
    const dto = PurchaseMapper.toDetailsDto(purchase);

    expect(dto).toMatchObject({ id: 'purchase-1', number: 7 });
    expect(dto).not.toHaveProperty('platform_cents');
    expect(dto).not.toHaveProperty('student_id');
    expect(dto.refund_requests[0]).not.toHaveProperty('decided_by');
  });

  it('lists who sold a purchase and where its refund stands', () => {
    const { data } = PurchaseMapper.toListDto({
      data: [purchase, { ...purchase, refund_requests: [], thumbnail: null }],
      meta: { total: 2, page: 1, limit: 20 },
    });

    expect(data[0]).toMatchObject({
      thumbnail: { id: 'file-1', url: 'url' },
      author: { id: 'user-2', name: 'Omar' },
      academy: null,
      refund_status: 'rejected',
    });
    expect(data[0]).not.toHaveProperty('refund_requests');
    expect(data[1]).toMatchObject({ thumbnail: null, refund_status: null });
  });

  it('gives staff the split, the student and who sold it', () => {
    const expected = {
      platform_cents: 20,
      student,
      thumbnail: { id: 'file-1', url: 'url' },
      author: { id: 'user-2', name: 'Omar' },
      refund_status: 'rejected',
    };

    expect(
      PurchaseMapper.toStaffDetailsDto({ ...purchase, student }),
    ).toMatchObject(expected);
    expect(
      PurchaseMapper.toStaffListDto({
        data: [{ ...purchase, student }],
        meta: { total: 1, page: 1, limit: 20 },
      }).data[0],
    ).toMatchObject(expected);
  });

  it('says there is no pending purchase with null', () => {
    expect(PurchaseMapper.toPendingDto(null)).toEqual({ purchase: null });
  });

  it('gives the decision its purchase, split and progress', () => {
    const request = {
      id: 'request-1',
      purchase: { ...purchase, student },
      progress_percent: 30,
    } as unknown as StaffRefundRequestDetails;

    expect(RefundRequestMapper.toDetailsDto(request)).toMatchObject({
      progress_percent: 30,
      student,
      purchase: {
        platform_cents: 20,
        student,
        author: { name: 'Omar' },
        refund_status: 'rejected',
      },
    });
    const { data } = RefundRequestMapper.toListDto({
      data: [request],
      meta: { total: 1, page: 1, limit: 20 },
    });
    expect(data[0]).toMatchObject({
      student,
      purchase: { thumbnail: { url: 'url' } },
    });
    expect(data[0]?.purchase).not.toHaveProperty('platform_cents');
  });
});
