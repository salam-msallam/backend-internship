import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFamilyDto {
  @ApiProperty({ example: 'Ahmad Khaled', minLength: 2, maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fatherName!: string;

  @ApiProperty({
    example: '+963912345678',
    pattern: '^\\+963[0-9]{9}$',
    description: 'Syrian country code +963 followed by exactly 9 digits',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/[\s()-]/g, '') : value,
  )
  @IsString()
  @Matches(/^\+963[0-9]{9}$/, {
    message: 'phone must start with +963 followed by exactly 9 digits',
  })
  phone!: string;

  @ApiProperty({ example: 'دمشق', minLength: 2, maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  region!: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 100 })
  @IsInt()
  @Min(1)
  @Max(100)
  membersCount!: number;
}
