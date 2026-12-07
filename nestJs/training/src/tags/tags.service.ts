import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTagDto, userId: number) {
    return this.prisma.tag.create({
      data: {
        name: dto.name,
        userId,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
    });
  }

  findAll(userId: number) {
    return this.prisma.tag.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  remove(id: number, userId: number) {
    return this.prisma.tag.delete({
      where: { id, userId },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
