import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { AcademyMapper } from '../../../src/iam/mappers/academy.mapper';
import { AcademyDetailsResponseDto } from '../../../src/iam/dto/response/academy-details.dto';
import { AcademyResponseDto } from '../../../src/iam/dto/response/academy.dto';
import { academyRow } from '../../helpers/rows';

describe('AcademyMapper', () => {
  const row = academyRow({ logo_id: 'file-1', logo_url: 'https://cdn/x.png' });

  it('toDto narrows the logo to id + url and drops its foreign key', () => {
    const dto = AcademyMapper.toDto(row);

    expect(dto).toBeInstanceOf(AcademyResponseDto);
    expect(dto).not.toHaveProperty('logo_id');
    expect(dto).not.toHaveProperty('role');
    expect({ ...dto.logo }).toEqual({ id: 'file-1', url: 'https://cdn/x.png' });
  });

  it.each([AcademyRole.owner, null])(
    'toDetailsDto adds the role of the caller: %s',
    (role) => {
      const dto = AcademyMapper.toDetailsDto({ academy: row, role });

      expect(dto).toBeInstanceOf(AcademyDetailsResponseDto);
      expect(dto).toMatchObject({ id: 'academy-1', role });
    },
  );

  it('toListDto maps every row and keeps the meta', () => {
    const result = AcademyMapper.toListDto({
      data: [row],
      meta: { total: 1, page: 1, limit: 20 },
    });

    expect(result.data[0]).toBeInstanceOf(AcademyResponseDto);
    expect({ ...result.meta }).toEqual({ total: 1, page: 1, limit: 20 });
  });
});
