import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";

export class CreateIncidenteDto {
  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @MaxLength(10000)
  descripcion!: string;

  @ApiProperty({ format: "date", example: "2026-12-01" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  fecha!: string;

  @ApiProperty({ type: [String], minItems: 1, uniqueItems: true })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(/^\S(?:.*\S)?$/, { each: true })
  @MaxLength(36, { each: true })
  residentesIds!: string[];
}
