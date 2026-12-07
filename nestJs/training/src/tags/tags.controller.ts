import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthUser } from '../auth/auth-user.interface.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { PositiveIntIdPipe } from '../common/pipes/positive-int-id/positive-int-id.pipe.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { TagsService } from './tags.service.js';

@Controller('tags')
@UseGuards(JwtAuthGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post()
  create(@Body() dto: CreateTagDto, @CurrentUser() user: AuthUser) {
    return this.tagsService.create(dto, user.sub);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.tagsService.findAll(user.sub);
  }

  @Delete(':id')
  remove(
    @Param('id', PositiveIntIdPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tagsService.remove(Number(id), user.sub);
  }
}
