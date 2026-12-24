import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsUUID, MaxLength } from "class-validator";

export class UploadForwardedImageDto {
  @ApiProperty({
    format: "uuid",
    description: "The id of the new file. Sending it again stores nothing.",
  })
  @IsUUID()
  id: string;

  @ApiProperty({ example: "avatar.png" })
  @IsString()
  @MaxLength(1000)
  name: string;
}
