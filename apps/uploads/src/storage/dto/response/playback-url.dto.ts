import { ApiProperty } from "@nestjs/swagger";
import type { PlaybackUrl } from "@repo/backend/uploads-contract";
import { Expose } from "class-transformer";

export class PlaybackUrlResponseDto implements PlaybackUrl {
  @ApiProperty({ format: "uri" })
  @Expose()
  url: string;

  @ApiProperty({ format: "date-time" })
  @Expose()
  expires_at: Date;
}
