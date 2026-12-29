import {
  type CanActivate,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class SignUpOpenGuard implements CanActivate {
  canActivate(): boolean {
    if (process.env.SIGN_UP_OPEN !== 'true') {
      throw new ForbiddenException('Sign-up is closed');
    }
    return true;
  }
}
