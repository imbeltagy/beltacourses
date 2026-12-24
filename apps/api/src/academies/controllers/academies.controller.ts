import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { AcademyAccess } from '../../iam/access/access.types';
import {
  CLIENT_ROLES,
  MODERATOR_ROLES,
} from '../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { AcademiesService } from '../modules/academy/academies.service';
import { AcademyMapper } from '../mappers/academy.mapper';
import { CreateAcademyDto } from '../dto/request/create-academy.dto';
import { ListAcademiesQueryDto } from '../dto/request/list-academies.dto';
import { UpdateAcademyDto } from '../dto/request/update-academy.dto';
import { AcademyDetailsResponseDto } from '../dto/response/academy-details.dto';
import { AcademyResponseDto } from '../dto/response/academy.dto';
import { ListAcademiesResponseDto } from '../dto/response/list-academies.dto';
import { IMAGE_UPLOAD } from '../../storage/upload.options';

@ApiTags('academies')
@Controller('academies')
export class AcademiesController {
  constructor(private readonly academies: AcademiesService) {}

  @Post()
  @Auth({ roles: CLIENT_ROLES })
  @UseInterceptors(FileInterceptor('logo', IMAGE_UPLOAD))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create an academy',
    description: 'The caller becomes its owner.',
  })
  @ApiCreatedResponse({ type: AcademyResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`USER_NOT_FOUND`: the caller has just been deleted.',
  })
  async create(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateAcademyDto,
    @UploadedFile() logo?: Express.Multer.File,
  ): Promise<AcademyResponseDto> {
    const academy = await this.academies.create(user.id, dto, logo);
    return AcademyMapper.toDto(academy);
  }

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.ACADEMIES_READ })
  @ApiOperation({ summary: 'List every academy (admins only)' })
  @ApiOkResponse({ type: ListAcademiesResponseDto })
  async list(
    @Query() query: ListAcademiesQueryDto,
  ): Promise<ListAcademiesResponseDto> {
    const result = await this.academies.list(query);
    return AcademyMapper.toListDto(result);
  }

  @Get(':academyId')
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_READ,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'Get an academy by id',
    description: 'For its members, and for admins with `academies:read`.',
  })
  @ApiParam({ name: 'academyId', format: 'uuid' })
  @ApiOkResponse({ type: AcademyDetailsResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  getById(
    @AccessResource('academies') access: AcademyAccess,
  ): AcademyDetailsResponseDto {
    return AcademyMapper.toDetailsDto(access);
  }

  @Patch(':academyId')
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_UPDATE,
    access: { academies: { param: 'academyId' } },
  })
  @UseInterceptors(FileInterceptor('logo', IMAGE_UPLOAD))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Update an academy',
    description: 'For its owner, and for admins with `academies:update`.',
  })
  @ApiParam({ name: 'academyId', format: 'uuid' })
  @ApiOkResponse({ type: AcademyResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  async update(
    @AccessResource('academies') { academy }: AcademyAccess,
    @Body() dto: UpdateAcademyDto,
    @UploadedFile() logo?: Express.Multer.File,
  ): Promise<AcademyResponseDto> {
    const updated = await this.academies.update(academy, dto, logo);
    return AcademyMapper.toDto(updated);
  }
}
