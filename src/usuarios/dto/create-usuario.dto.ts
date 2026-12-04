import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMinSize, ArrayUnique, IsArray, IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Role } from '../../common/enums/roles.enum';

export class CreateUsuarioDto {
  @ApiProperty({
    description: 'Correo del nuevo usuario',
    example: 'usuario.prueba@casaestudiantil.co',
    maxLength: 150,
  })
  @IsEmail()
  @MaxLength(150)
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  correo!: string;

  @ApiProperty({
    description: 'Documento de identidad (opcional, también sirve para iniciar sesión)',
    example: '1000000002',
    maxLength: 30,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed.length ? trimmed : undefined;
  })
  numeroDocumento?: string;

  @ApiProperty({
    description: 'Contraseña inicial del usuario',
    example: 'Usuario117.',
    minLength: 9,
    maxLength: 72,
  })
  @IsString()
  @MinLength(9)
  @MaxLength(72)
  contrasena!: string;

  @ApiProperty({
    description: 'Roles asignados al usuario',
    enum: Role,
    isArray: true,
    example: [Role.ASPIRANTE_RESIDENTE],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(Role, { each: true })
  roles!: Role[];
}
