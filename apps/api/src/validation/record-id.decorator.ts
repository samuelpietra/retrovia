import { NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';

/** An id in the wrong format answers as one that doesn't exist. */
export const RecordId = (name: string) =>
  Param(
    name,
    new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException() }),
  );
