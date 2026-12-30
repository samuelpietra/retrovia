import type { Metadata } from 'next';
import { Sign } from '@/components/sign';
import { SignLink } from '@/components/sign-link';
import { BreakScreen } from './_components/break-screen';
import { ButtonVariants } from './_components/button-variants';
import { DeleteRecord } from './_components/delete-record';
import { FieldStates } from './_components/field-states';
import { NoAnimations } from './_components/no-animations';
import { SavingForm } from './_components/saving-form';
import { Section } from './_components/section';

export const metadata: Metadata = {
  title: 'Design · Retrovia',
  robots: { index: false },
};

export default function DesignPage() {
  return (
    // The only page that is not translated: it is for developers.
    <div lang="en">
      <Sign
        kind="settings"
        title="Design"
        start={
          <SignLink back href="/">
            Home
          </SignLink>
        }
      />
      <main className="column pb-16">
        <Section title="Form">
          <SavingForm />
        </Section>
        <Section title="Field states">
          <FieldStates />
        </Section>
        <Section title="Buttons">
          <ButtonVariants />
        </Section>
        <Section title="Confirmation">
          <DeleteRecord />
        </Section>
        <Section title="Error page">
          <BreakScreen />
        </Section>
        <Section title="Settings">
          <NoAnimations />
        </Section>
      </main>
    </div>
  );
}
