import React from "react";
import type { Monitor } from "@/@types";
import { useDeleteMonitor } from "@/hooks/monitor";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";

type Props = {
  monitor: Monitor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
};

const DeleteMonitorDialog = ({
  monitor,
  open,
  onOpenChange,
  onDeleted,
}: Props) => {
  const [confirmName, setConfirmName] = React.useState("");
  const { mutate, isPending } = useDeleteMonitor();

  React.useEffect(() => {
    if (open) setConfirmName("");
  }, [open, monitor]);

  if (!monitor) return null;

  const isMatched = confirmName.trim() === monitor.name;

  const handleDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMatched) return;
    mutate(
      { monitorId: monitor.id, name: confirmName.trim() },
      {
        onSuccess: () => {
          onOpenChange(false);
          onDeleted?.();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Monitor?</DialogTitle>
          <DialogDescription>
            This will permanently remove <strong className="text-zinc-200">{monitor.name}</strong> along with all its ping logs and incident history.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleDelete} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="confirm-monitor-name" className="text-xs text-zinc-400">
              Type <span className="font-mono font-semibold text-zinc-200">{monitor.name}</span> to confirm
            </Label>
            <Input
              id="confirm-monitor-name"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={monitor.name}
              disabled={isPending}
              className="border-zinc-800 bg-zinc-900/60"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className="border-zinc-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isMatched}
              loading={isPending}
            >
              Delete Monitor
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteMonitorDialog;
