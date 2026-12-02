import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class CompleteApplicantProfileDto {
  @ApiProperty({ example: 19, minimum: 1, maximum: 120 })
  @IsInt()
  @Min(1)
  @Max(120)
  edad!: number;

  @ApiProperty({ example: 4.2, minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  promedio!: number;
}
