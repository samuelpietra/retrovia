import { HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export class FieldError {
  @ApiProperty({ example: 'shop.city' })
  field!: string;

  @ApiProperty({
    description: 'The name of the class-validator rule that failed.',
    example: 'isString',
  })
  code!: string;

  @ApiProperty({ example: 'city must be a string' })
  message!: string;
}

export class ValidationErrorResponse {
  @ApiProperty({ example: HttpStatus.UNPROCESSABLE_ENTITY })
  statusCode!: number;

  @ApiProperty({ example: 'Unprocessable Entity' })
  error!: string;

  @ApiProperty({ example: 'Validation failed' })
  message!: string;

  @ApiProperty({ type: [FieldError] })
  errors!: FieldError[];
}
