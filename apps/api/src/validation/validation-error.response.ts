import { HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export class FieldError {
  @ApiProperty({ example: 'shop.city' })
  field!: string;

  @ApiProperty({
    description:
      'What is wrong: the code of the Zod issue, or one of ours, such as `common_password`.',
    example: 'invalid_type',
  })
  code!: string;

  @ApiProperty({ example: 'Invalid input: expected string, received number' })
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
