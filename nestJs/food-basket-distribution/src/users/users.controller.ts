import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { CreateVolunteerDto } from './dto/create-volunteer.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Volunteers')
@ApiBearerAuth()
@Controller('volunteers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a volunteer account (admin only)' })
  create(@Body() createVolunteerDto: CreateVolunteerDto) {
    return this.usersService.createVolunteer(createVolunteerDto);
  }
}
