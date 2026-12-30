import { HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export class SessionResponse {
  @ApiProperty({ example: 'driver@example.com' })
  email!: string;
}

export class UnconfirmedEmailResponse {
  @ApiProperty({ example: HttpStatus.FORBIDDEN })
  statusCode!: number;

  @ApiProperty({ example: 'The email is not confirmed' })
  message!: string;

  @ApiProperty({ format: 'uuid', description: 'To ask for another link.' })
  accountId!: string;
}
