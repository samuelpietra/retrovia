import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { ApiProvider } from '@/components/api-provider';
import {
  signUpBodyPasswordMax,
  signUpBodyPasswordMin,
} from '@/lib/api/generated/schemas';
import { SignUp } from './_components/sign-up';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signUp');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function SignUpPage() {
  return (
    <ApiProvider>
      {/* Read here because in the browser this file would bring all of Zod. */}
      <SignUp
        passwordLimits={{
          min: signUpBodyPasswordMin,
          max: signUpBodyPasswordMax,
        }}
      />
    </ApiProvider>
  );
}
