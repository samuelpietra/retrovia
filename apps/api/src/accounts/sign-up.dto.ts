import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength, MinLength } from 'class-validator';
import { IsNotCommonPassword } from './password/is-not-common-password.decorator.js';

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;

export class SignUpDto {
  @ApiProperty({ format: 'email', example: 'driver@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description:
      'Any characters, spaces included. The most used passwords are refused.',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    example: 'green fox in the garage',
  })
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @IsNotCommonPassword()
  password!: string;
}
