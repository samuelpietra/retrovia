import { ApiProperty } from '@nestjs/swagger';

export class ConfirmedEmailResponse {
  @ApiProperty({
    description: 'If this browser is signed in to the account.',
  })
  signedIn!: boolean;
}
