import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsOptional } from "class-validator";
import { ReleaseFilesDto } from "./release-files.dto";

export class LinkFilesDto extends ReleaseFilesDto {
  @ApiPropertyOptional({
    description:
      "The one place that uses them: nobody can use them a second time.",
  })
  @IsOptional()
  @IsBoolean()
  sole_use?: boolean;
}
