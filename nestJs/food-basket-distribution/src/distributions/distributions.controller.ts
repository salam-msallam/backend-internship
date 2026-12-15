import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type.js';
import { Role } from '../generated/prisma/enums.js';
import { DistributionsService } from './distributions.service.js';
import { CreateDistributionDto } from './dto/create-distribution.dto.js';

@ApiTags('Distributions')
@ApiBearerAuth()
@Controller('distributions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.VOLUNTEER)
export class DistributionsController {
  constructor(private readonly distributionsService: DistributionsService) {}

  @Post()
  @ApiOperation({ summary: 'Record a family receiving a campaign basket' })
  create(
    @Body() createDistributionDto: CreateDistributionDto,
    @CurrentUser() volunteer: AuthenticatedUser,
  ) {
    return this.distributionsService.create(
      createDistributionDto,
      volunteer.id,
    );
  }
}
