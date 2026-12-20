import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { POSTGRES_INTEGER_MAX } from '../../common/database-limits.js';

export class FamilyIdParamDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  id!: number;
}
