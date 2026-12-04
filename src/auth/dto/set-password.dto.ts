import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class SetPasswordDto {
  @ApiProperty({
    description: 'Token recibido para establecer la contraseña',
    example: '9f2c7a1b4e8d4f3a9b6c0d2e5f7a8b1c',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  token!: string;

  @ApiProperty({
    description: 'Nueva contraseña del usuario',
    example: 'Jonier117.',
    minLength: 9,
    maxLength: 72,
  })
  @IsString()
  @MinLength(9)
  @MaxLength(72)
  contrasena!: string;
}
