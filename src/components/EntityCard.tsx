import type { ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface EntityCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * A list item card with a large clickable area (opens the item) plus small
 * rename/delete actions. Reused for both coaches and workshops so the two
 * lists stay visually and behaviourally identical.
 */
export function EntityCard({
  title,
  subtitle,
  icon,
  onOpen,
  onEdit,
  onDelete,
}: EntityCardProps) {
  return (
    <Card className="flex items-center gap-1 p-2 transition-colors hover:border-primary/40">
      <button
        onClick={onOpen}
        className="flex flex-1 items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-accent/60"
      >
        {icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate font-semibold">{title}</span>
          {subtitle && (
            <span className="block truncate text-sm text-muted-foreground">
              {subtitle}
            </span>
          )}
        </span>
      </button>

      <Button
        variant="ghost"
        size="icon"
        aria-label={`Rename ${title}`}
        onClick={onEdit}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${title}`}
        onClick={onDelete}
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </Card>
  );
}
