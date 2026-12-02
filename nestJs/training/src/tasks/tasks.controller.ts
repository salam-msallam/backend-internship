import { Controller, Get, Param, Query } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { Body, Post } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { Patch, Delete } from '@nestjs/common';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { PositiveIntIdPipe } from '../common/pipes/positive-int-id/positive-int-id.pipe.js';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/auth-user.interface.js';
import { TasksQueryDto } from './dto/tasks-query.dto.js';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Body() createTaskDto: CreateTaskDto, @CurrentUser() user: AuthUser) {
    return this.tasksService.create(createTaskDto, user.sub);
  }

  @Get()
  findAll(@Query() query: TasksQueryDto, @CurrentUser() user: AuthUser) {
    return this.tasksService.findAll(user.sub, query);
  }

  @Get(':id')
  findOne(
    @Param('id', PositiveIntIdPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.findOne(Number(id), user.sub);
  }

  @Patch(':id')
  update(
    @Param('id', PositiveIntIdPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.update(Number(id), updateTaskDto, user.sub);
  }

  @Delete(':id')
  remove(
    @Param('id', PositiveIntIdPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.remove(Number(id), user.sub);
  }
}
