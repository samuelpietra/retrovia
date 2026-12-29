import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

export function DeleteRecord() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="quiet-danger">Delete record</Button>
      </AlertDialogTrigger>
      <AlertDialogContent lang="en">
        <AlertDialogTitle>Delete this record?</AlertDialogTitle>
        <AlertDialogDescription>
          The visit of Dec 22 and its invoice will be deleted for good.
        </AlertDialogDescription>
        <div className="mt-6 grid justify-items-center gap-2">
          <AlertDialogAction asChild>
            <Button variant="danger">Delete record</Button>
          </AlertDialogAction>
          <AlertDialogCancel asChild>
            <Button variant="quiet">Keep it</Button>
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
