import { ApiProperty } from "@nestjs/swagger";
import type { StoredFile } from "@repo/backend/uploads-contract";
import { Expose } from "class-transformer";
import { FileVisibility } from "../../../../generated/prisma/client";

export class StoredFileResponseDto implements StoredFile {
  @ApiProperty({ format: "uuid" })
  @Expose()
  id: string;

  @ApiProperty({ nullable: true, type: String, format: "uri" })
  @Expose()
  url: string | null;

  @ApiProperty({ enum: FileVisibility, enumName: "FileVisibility" })
  @Expose()
  visibility: FileVisibility;

  @ApiProperty({ example: "image/png" })
  @Expose()
  mime_type: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  uploaded_by: string | null;

  @ApiProperty({ nullable: true, type: String, format: "date-time" })
  @Expose()
  linked_at: Date | null;
}
