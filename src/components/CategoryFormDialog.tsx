import { useEffect, useState, type FormEvent } from "react";

import type { CategoryKind } from "@/types";
import { CATEGORY_KINDS, DEFAULT_CATEGORY_KIND } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialKind?: CategoryKind;
  onSubmit: (name: string, kind: CategoryKind) => Promise<void> | void;
}

/** Create or edit a category: a name plus a kind (workshop, course, offer...). */
export function CategoryFormDialog({
  open,
  onOpenChange,
  title,
  submitLabel,
  initialName = "",
  initialKind = DEFAULT_CATEGORY_KIND,
  onSubmit,
}: CategoryFormDialogProps) {
  const [name, setName] = useState(initialName);
  const [kind, setKind] = useState<CategoryKind>(initialKind);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setKind(initialKind);
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialName, initialKind]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Please enter a name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(name.trim(), kind);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="mb-2 block text-sm font-medium">Name</label>
              <Input
                autoFocus
                value={name}
                placeholder="e.g. Diwali Special Offer"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Kind</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as CategoryKind)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {CATEGORY_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label} - {k.hint}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
