import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { CreateFamilyDto } from './dto/create-family.dto.js';
import { FamilyIdParamDto } from './dto/family-id-param.dto.js';
import { ListFamiliesQueryDto } from './dto/list-families-query.dto.js';
import { UpdateFamilyRegionDto } from './dto/update-family-region.dto.js';
import { FamiliesService } from './families.service.js';

@ApiTags('Families')
@ApiBearerAuth()
@Controller('families')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.VOLUNTEER)
export class FamiliesController {
  constructor(private readonly familiesService: FamiliesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a family' })
  create(@Body() createFamilyDto: CreateFamilyDto) {
    return this.familiesService.create(createFamilyDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Search and browse families using cursor pagination',
  })
  findAll(@Query() query: ListFamiliesQueryDto) {
    return this.familiesService.findAll(query);
  }

  @Patch(':id/region')
  @Roles(Role.ADMIN)
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'Family ID between 1 and 2147483647',
  })
  @ApiOperation({ summary: 'Update a family region (admin only)' })
  updateRegion(
    @Param() params: FamilyIdParamDto,
    @Body() updateFamilyRegionDto: UpdateFamilyRegionDto,
  ) {
    return this.familiesService.updateRegion(params.id, updateFamilyRegionDto);
  }
}
