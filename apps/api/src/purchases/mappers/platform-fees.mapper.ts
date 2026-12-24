import { plainToInstance } from 'class-transformer';
import { PlatformFeesResponseDto } from '../dto/response/platform-fees.dto';
import type { PlatformFees } from '../modules/platform-fees/platform-fees.service';

export class PlatformFeesMapper {
  static toDto(fees: PlatformFees): PlatformFeesResponseDto {
    return plainToInstance(PlatformFeesResponseDto, fees, {
      excludeExtraneousValues: true,
    });
  }
}
