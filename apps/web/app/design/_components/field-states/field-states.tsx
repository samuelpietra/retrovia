import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export function FieldStates() {
  return (
    <div className="grid gap-5">
      <Field label="Odometer" hint="Last record: 88,104 km">
        <Input inputMode="numeric" defaultValue="88,530" />
      </Field>
      <Field
        label="Date"
        error="The date is after today. Enter today or an earlier day."
      >
        <Input defaultValue="Dec 31, 2026" />
      </Field>
      <Field label="Currency" hint="Locked after the first record.">
        <Input disabled defaultValue="Brazilian real" />
      </Field>
    </div>
  );
}
