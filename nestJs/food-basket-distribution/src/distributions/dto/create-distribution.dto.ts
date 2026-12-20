import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { POSTGRES_INTEGER_MAX } from '../../common/database-limits.js';

export class CreateDistributionDto {
  @ApiProperty({ example: 1, minimum: 1, maximum: POSTGRES_INTEGER_MAX })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  familyId!: number;

  @ApiProperty({ example: 1, minimum: 1, maximum: POSTGRES_INTEGER_MAX })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  campaignId!: number;
}
