import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { SortOrder, TaskSortBy, TasksQueryDto } from './dto/tasks-query.dto.js';
import type { Prisma } from '../generated/prisma/client.js';

const TASK_TAGS_INCLUDE = {
  tags: {
    include: {
      tag: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.TaskInclude;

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

  async addTag(taskId: number, tagId: number, userId: number) {
    const [task, tag] = await this.prisma.$transaction([
      this.prisma.task.findFirst({
        where: { id: taskId, userId },
        select: { id: true },
      }),
      this.prisma.tag.findFirst({
        where: { id: tagId, userId },
        select: { id: true },
      }),
    ]);

    if (!task || !tag) {
      throw new NotFoundException('Task or tag not found');
    }

    return this.prisma.taskTag.create({
      data: { taskId, tagId },
      select: {
        assignedAt: true,
        tag: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async removeTag(taskId: number, tagId: number, userId: number) {
    const result = await this.prisma.taskTag.deleteMany({
      where: {
        taskId,
        tagId,
        task: { userId },
        tag: { userId },
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Task-tag relation not found');
    }

    return { message: 'Tag removed from task' };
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
        include: TASK_TAGS_INCLUDE,
        omit: { userId: true },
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

  async getStats(userId: number) {
    const [summary, tasksByCompletion] = await this.prisma.$transaction([
      this.prisma.task.aggregate({
        where: { userId },
        _count: { _all: true },
        _min: { createdAt: true },
        _max: { createdAt: true },
      }),
      this.prisma.task.groupBy({
        by: ['completed'],
        where: { userId },
        _count: { _all: true },
      }),
    ]);

    const completed =
      tasksByCompletion.find((group) => group.completed)?._count._all ?? 0;
    const pending =
      tasksByCompletion.find((group) => !group.completed)?._count._all ?? 0;

    return {
      total: summary._count._all,
      completed,
      pending,
      oldestTaskCreatedAt: summary._min.createdAt,
      newestTaskCreatedAt: summary._max.createdAt,
    };
  }

  async findOne(id: number, userId: number) {
    const task = await this.prisma.task.findFirst({
      where: {
        id,
        userId,
      },
      include: TASK_TAGS_INCLUDE,
      omit: { userId: true },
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
