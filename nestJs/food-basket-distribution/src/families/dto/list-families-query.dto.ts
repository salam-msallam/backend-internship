import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum FamilySortBy {
  MEMBERS_COUNT = 'membersCount',
  CREATED_AT = 'createdAt',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class ListFamiliesQueryDto {
  @ApiPropertyOptional({
    description: "Search within the father's name",
    example: 'Ahmad',
  })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const search = value.trim();
    return search.length > 0 ? search : undefined;
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: FamilySortBy,
    default: FamilySortBy.CREATED_AT,
  })
  @IsOptional()
  @IsEnum(FamilySortBy)
  sortBy: FamilySortBy = FamilySortBy.CREATED_AT;

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.DESC })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder: SortOrder = SortOrder.DESC;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ description: 'Opaque cursor returned by the API' })
  @IsOptional()
  @IsString()
  cursor?: string;
}
