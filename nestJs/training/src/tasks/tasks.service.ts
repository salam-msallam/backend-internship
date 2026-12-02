import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { SortOrder, TaskSortBy, TasksQueryDto } from './dto/tasks-query.dto.js';
import type { Prisma } from '../generated/prisma/client.js';

const TASK_LIST_SELECT = {
  id: true,
  title: true,
  description: true,
  completed: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskSelect;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createTaskDto: CreateTaskDto, userId: number) {
    return this.prisma.task.create({
      data: {
        title: createTaskDto.title,
        description: createTaskDto.description,
        completed: createTaskDto.completed ?? false,
        userId,
      },
    });
  }

  async findAll(userId: number, query: TasksQueryDto) {
    const where: Prisma.TaskWhereInput = {
      userId,
      ...(query.completed !== undefined && {
        completed: query.completed,
      }),
      ...(query.search && {
        OR: [
          {
            title: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const orderBy: Prisma.TaskOrderByWithRelationInput = {
      [query.sortBy ?? TaskSortBy.CreatedAt]: query.order ?? SortOrder.Desc,
    };
    const skip = (query.page - 1) * query.limit;

    const [tasks, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
        select: TASK_LIST_SELECT,
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(id: number, userId: number) {
    const task = await this.prisma.task.findFirst({
      where: {
        id,
        userId,
      },
    });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  async update(id: number, dto: UpdateTaskDto, userId: number) {
    return this.prisma.task.update({
      where: { id, userId },
      data: {
        title: dto.title,
        description: dto.description,
        completed: dto.completed,
      },
    });
  }
  async remove(id: number, userId: number) {
    return this.prisma.task.delete({
      where: { id, userId },
    });
  }
}
