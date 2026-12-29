import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { IsNotCommonPassword } from './password/is-not-common-password.decorator.js';
import { TransformText } from './transform-text.decorator.js';

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;

// The same accented letter can arrive as one character or as two.
function joinAccents(text: string) {
  return text.normalize('NFC');
}

function normalizeEmail(email: string) {
  // IsEmail throws on half of a surrogate pair, and this replaces it.
  return joinAccents(email.toWellFormed()).toLowerCase();
}

export class SignUpDto {
  @ApiProperty({ format: 'email', example: 'driver@example.com' })
  @TransformText(normalizeEmail)
  @IsEmail()
  email!: string;

  @ApiProperty({
    description:
      'Any characters, spaces included. The most used passwords are refused.',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    example: 'green fox in the garage',
  })
  @TransformText(joinAccents)
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @IsNotCommonPassword()
  password!: string;
}
