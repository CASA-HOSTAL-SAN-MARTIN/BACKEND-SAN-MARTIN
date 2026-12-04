import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @ApiProperty({
    description: 'Documento o correo del usuario',
    example: 'admin',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  identificador!: string;

  @ApiProperty({
    description: 'Contraseña del usuario',
    example: 'admin',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  contrasena!: string;
}
