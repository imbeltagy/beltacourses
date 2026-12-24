import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateRefundRequestDto } from '../../../../src/purchases/dto/request/create-refund-request.dto';
import { RejectRefundRequestDto } from '../../../../src/purchases/dto/request/reject-refund-request.dto';

describe.each([CreateRefundRequestDto, RejectRefundRequestDto])('%p', (Dto) => {
  const invalid = (body: object) =>
    validateSync(plainToInstance(Dto, body)).length > 0;

  it.each([{}, { reason: '   ' }, { reason: 'x'.repeat(1001) }])(
    'refuses %j',
    (body) => expect(invalid(body)).toBe(true),
  );

  it('accepts a reason', () => {
    expect(invalid({ reason: 'Not what I expected' })).toBe(false);
  });
});
