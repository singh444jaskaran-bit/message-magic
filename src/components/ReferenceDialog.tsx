import { useEffect, useState } from "react";

import type { Tone } from "@/types";
import { DEFAULT_TONE, TONES } from "@/lib/tones";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ReferenceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (text: string, tone: Tone) => Promise<void>;
}

/**
 * Paste in messages you've sent before, so the AI can study your real voice.
 * "Save & add another" keeps the dialog open for fast bulk entry.
 */
export function ReferenceDialog({
  open,
  onOpenChange,
  onSave,
}: ReferenceDialogProps) {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setText("");
      setTone(DEFAULT_TONE);
      setSaving(false);
      setSavedCount(0);
      setError(null);
    }
  }, [open]);

  async function save(keepOpen: boolean) {
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Please paste a message first.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(trimmed, tone);
      if (keepOpen) {
        setText("");
        setSavedCount((count) => count + 1);
        setSaving(false);
      } else {
        onOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a past message</DialogTitle>
          <DialogDescription>
            Paste a message you've sent before. The AI studies these examples to
            match your voice when writing new ones.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <label className="mb-2 block text-sm font-medium">Message</label>
            <Textarea
              autoFocus
              rows={6}
              value={text}
              placeholder="Paste your previous message here..."
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Tone</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as Tone)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {TONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label} - {t.hint}
                </option>
              ))}
            </select>
          </div>
          {savedCount > 0 && (
            <p className="text-sm text-muted-foreground">
              {savedCount} saved. Paste another, or click Done.
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Done
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => save(true)}
            disabled={saving}
          >
            Save &amp; add another
          </Button>
          <Button type="button" onClick={() => save(false)} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
