import { Button } from '@/components/ui/button';

export function ButtonVariants() {
  return (
    <div className="grid justify-items-start gap-3">
      <Button>New record</Button>
      <Button variant="secondary">Repeat last shop</Button>
      <Button variant="quiet">Cancel</Button>
      <Button disabled>Unavailable</Button>
    </div>
  );
}
