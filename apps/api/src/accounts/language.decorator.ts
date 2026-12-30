import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { defaultLocale, type Locale, locales } from '@retrovia/shared';

interface LanguageRequest {
  acceptsLanguages(...languages: string[]): string | false;
}

/** The language of the screen, which the web app sends in `Accept-Language`. */
export const Language = createParamDecorator(
  (_: unknown, context: ExecutionContext): Locale => {
    const request = context.switchToHttp().getRequest<LanguageRequest>();
    const accepted = request.acceptsLanguages(...locales);
    return locales.find((locale) => locale === accepted) ?? defaultLocale;
  },
);
