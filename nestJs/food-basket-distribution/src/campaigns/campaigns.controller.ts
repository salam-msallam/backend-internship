import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
    description: 'Positive campaign ID',
  })
  @ApiOperation({
    summary: 'Get campaign basket totals and families that have not received',
  })
  getReport(
    @Param('id', ParseIntPipe) campaignId: number,
    @Query() query: CampaignReportQueryDto,
  ) {
    return this.campaignsService.getReport(campaignId, query);
  }
}
