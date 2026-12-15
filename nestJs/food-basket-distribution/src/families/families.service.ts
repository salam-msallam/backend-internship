import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateFamilyDto } from './dto/create-family.dto.js';
import {
  FamilySortBy,
  type ListFamiliesQueryDto,
  SortOrder,
} from './dto/list-families-query.dto.js';

interface FamilyCursor {
  version: 1;
  sortBy: FamilySortBy;
  sortOrder: SortOrder;
  search: string | null;
  value: number | string;
  id: number;
}

@Injectable()
export class FamiliesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createFamilyDto: CreateFamilyDto) {
    const phone = this.normalizePhone(createFamilyDto.phone);
    const existingFamily = await this.prisma.family.findUnique({
      where: { phone },
      select: { id: true },
    });

    if (existingFamily) {
      throw new ConflictException('Phone number is already in use');
    }

    try {
      return await this.prisma.family.create({
        data: {
          fatherName: createFamilyDto.fatherName.trim(),
          phone,
          region: createFamilyDto.region.trim(),
          membersCount: createFamilyDto.membersCount,
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Phone number is already in use');
      }

      throw error;
    }
  }

  async findAll(query: ListFamiliesQueryDto) {
    const cursor = query.cursor ? this.decodeCursor(query.cursor, query) : null;
    const searchWhere: Prisma.FamilyWhereInput | undefined = query.search
      ? {
          fatherName: {
            contains: query.search,
            mode: 'insensitive',
          },
        }
      : undefined;
    const cursorWhere = cursor ? this.buildCursorWhere(cursor) : undefined;
    const where: Prisma.FamilyWhereInput = {
      AND: [searchWhere, cursorWhere].filter(
        (condition): condition is Prisma.FamilyWhereInput => Boolean(condition),
      ),
    };
    const orderBy: Prisma.FamilyOrderByWithRelationInput[] = [
      { [query.sortBy]: query.sortOrder },
      { id: query.sortOrder },
    ];

    const rows = await this.prisma.family.findMany({
      where,
      orderBy,
      take: query.limit + 1,
    });
    const hasNextPage = rows.length > query.limit;
    const data = hasNextPage ? rows.slice(0, query.limit) : rows;
    const lastFamily = data.at(-1);

    return {
      data,
      pageInfo: {
        hasNextPage,
        nextCursor:
          hasNextPage && lastFamily
            ? this.encodeCursor(lastFamily, query)
            : null,
      },
    };
  }

  private buildCursorWhere(cursor: FamilyCursor): Prisma.FamilyWhereInput {
    const operator =
      cursor.sortOrder === SortOrder.ASC ? ('gt' as const) : ('lt' as const);

    if (cursor.sortBy === FamilySortBy.MEMBERS_COUNT) {
      const membersCount = cursor.value as number;

      return {
        OR: [
          { membersCount: { [operator]: membersCount } },
          {
            membersCount,
            id: { [operator]: cursor.id },
          },
        ],
      };
    }

    const createdAt = new Date(cursor.value as string);

    return {
      OR: [
        { createdAt: { [operator]: createdAt } },
        {
          createdAt,
          id: { [operator]: cursor.id },
        },
      ],
    };
  }

  private encodeCursor(
    family: { id: number; membersCount: number; createdAt: Date },
    query: ListFamiliesQueryDto,
  ): string {
    const cursor: FamilyCursor = {
      version: 1,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      search: query.search ?? null,
      value:
        query.sortBy === FamilySortBy.MEMBERS_COUNT
          ? family.membersCount
          : family.createdAt.toISOString(),
      id: family.id,
    };

    return Buffer.from(JSON.stringify(cursor)).toString('base64url');
  }

  private decodeCursor(
    encodedCursor: string,
    query: ListFamiliesQueryDto,
  ): FamilyCursor {
    try {
      const cursor = JSON.parse(
        Buffer.from(encodedCursor, 'base64url').toString('utf8'),
      ) as Partial<FamilyCursor>;
      const expectedSearch = query.search ?? null;
      const hasValidContext =
        cursor.version === 1 &&
        cursor.sortBy === query.sortBy &&
        cursor.sortOrder === query.sortOrder &&
        cursor.search === expectedSearch;
      const hasValidId = Number.isInteger(cursor.id) && Number(cursor.id) > 0;
      const hasValidValue =
        cursor.sortBy === FamilySortBy.MEMBERS_COUNT
          ? Number.isInteger(cursor.value) && Number(cursor.value) > 0
          : typeof cursor.value === 'string' &&
            !Number.isNaN(Date.parse(cursor.value));

      if (!hasValidContext || !hasValidId || !hasValidValue) {
        throw new Error('Invalid cursor data');
      }

      return cursor as FamilyCursor;
    } catch {
      throw new BadRequestException(
        'Invalid cursor or cursor does not match the current filters',
      );
    }
  }

  private normalizePhone(phone: string): string {
    return phone.trim().replace(/[\s()-]/g, '');
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
