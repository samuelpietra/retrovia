import { mdiLoading } from '@mdi/js';
import { cn } from '@/lib/utils';
import { Icon } from '../icon';

export function Spinner({ className }: { className?: string }) {
  return <Icon path={mdiLoading} className={cn('animate-spin', className)} />;
}
