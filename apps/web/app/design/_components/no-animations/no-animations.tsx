'use client';

import { Field } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';

export function NoAnimations() {
  return (
    <Field label="No animations" layout="inline">
      <Switch
        onCheckedChange={(off) => {
          document.documentElement.dataset.motion = off ? 'off' : '';
        }}
      />
    </Field>
  );
}
