import {
  Body,
  Controller,
  Get,
  Param,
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
import { CampaignsService } from './campaigns.service.js';
import { CampaignIdParamDto } from './dto/campaign-id-param.dto.js';
import { CampaignReportQueryDto } from './dto/campaign-report-query.dto.js';
import { CreateCampaignDto } from './dto/create-campaign.dto.js';

@ApiTags('Campaigns')
@ApiBearerAuth()
@Controller('campaigns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a distribution campaign (admin only)' })
  create(@Body() createCampaignDto: CreateCampaignDto) {
    return this.campaignsService.create(createCampaignDto);
  }

  @Get()
  @Roles(Role.ADMIN, Role.VOLUNTEER)
  @ApiOperation({ summary: 'List campaigns and remaining baskets' })
  findAll() {
    return this.campaignsService.findAll();
  }

  @Get(':id/report')
  @Roles(Role.ADMIN)
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'Campaign ID between 1 and 2147483647',
  })
  @ApiOperation({
    summary: 'Get campaign basket totals and families that have not received',
  })
  getReport(
    @Param() params: CampaignIdParamDto,
    @Query() query: CampaignReportQueryDto,
  ) {
    return this.campaignsService.getReport(params.id, query);
  }
}
