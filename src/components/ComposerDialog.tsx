import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  CreditCard,
  Image as ImageIcon,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Video,
  X,
} from "lucide-react";

import type { Tone } from "@/types";
import { DEFAULT_TONE, TONES } from "@/lib/tones";
import { generateMessage, transcribeAudio } from "@/lib/ai";
import { composeFinalMessage } from "@/lib/message";
import { fileToResizedDataUrl } from "@/lib/image";
import { useRecorder } from "@/hooks/useRecorder";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ComposerSavePayload {
  text: string;
  tone: Tone;
  zoomLink?: string;
  paymentLink?: string;
  imageUrl?: string;
}

interface ComposerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coachName: string;
  categoryName: string;
  categoryKind: string;
  examples: string[];
  /** Pre-filled from the last message in this category that carried each link. */
  lastZoomLink: string;
  lastPaymentLink: string;
  onSave: (payload: ComposerSavePayload) => Promise<void>;
}

/**
 * The AI composer. Describe the message, pick a tone, Generate; the result
 * appears in an editable box. Optional Zoom / payment links are pre-filled
 * from last time (leave them to reuse, edit to change, clear to omit) and are
 * appended to the message as a tidy footer when you save.
 */
export function ComposerDialog({
  open,
  onOpenChange,
  coachName,
  categoryName,
  categoryKind,
  examples,
  lastZoomLink,
  lastPaymentLink,
  onSave,
}: ComposerDialogProps) {
  const [brief, setBrief] = useState("");
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE);
  const [result, setResult] = useState("");
  const [source, setSource] = useState<"gemini" | "mock" | null>(null);
  const [zoomLink, setZoomLink] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorder = useRecorder();

  // Reset each time the dialog opens; pre-fill links from last time.
  useEffect(() => {
    if (open) {
      setBrief("");
      setTone(DEFAULT_TONE);
      setResult("");
      setSource(null);
      setZoomLink(lastZoomLink);
      setPaymentLink(lastPaymentLink);
      setImageUrl("");
      setImageBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setGenerating(false);
      setSaving(false);
      setTranscribing(false);
      setError(null);
    }
    // Intentionally only re-run when the dialog opens, using whatever the last
    // links are at that moment (see useAsync note about manual deps).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const hasLinks = zoomLink.trim() !== "" || paymentLink.trim() !== "";
  const finalPreview = composeFinalMessage(result, zoomLink, paymentLink);

  async function handleGenerate() {
    if (!brief.trim()) {
      setError("Tell the AI what the message is about first.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await generateMessage({
        brief: brief.trim(),
        tone,
        coachName,
        categoryName,
        categoryKind,
        examples,
      });
      setResult(res.text);
      setSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't generate.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleMicToggle() {
    setError(null);

    // If we're already recording, stop and transcribe.
    if (recorder.recording) {
      setTranscribing(true);
      try {
        const audio = await recorder.stop();
        if (!audio) {
          setError("That recording was empty. Please try again.");
          return;
        }
        const { text } = await transcribeAudio(audio);
        // Append to whatever's already in the brief, so you can dictate in parts.
        setBrief((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Transcription failed.");
      } finally {
        setTranscribing(false);
      }
      return;
    }

    // Otherwise, start recording.
    try {
      await recorder.start();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start recording.");
    }
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    setError(null);
    try {
      setImageUrl(await fileToResizedDataUrl(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't process image.");
    } finally {
      setImageBusy(false);
    }
  }

  function removeImage() {
    setImageUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!result.trim()) {
      setError("Nothing to save yet — generate a message or write your own.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        text: composeFinalMessage(result, zoomLink, paymentLink),
        tone,
        zoomLink: zoomLink.trim() || undefined,
        paymentLink: paymentLink.trim() || undefined,
        imageUrl: imageUrl || undefined,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Compose a message</DialogTitle>
            <DialogDescription>
              Describe what you want to say. The AI writes a WhatsApp-ready
              message you can edit before saving.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="block text-sm font-medium">
                  What's this message about?
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant={recorder.recording ? "destructive" : "outline"}
                  className="gap-1.5"
                  onClick={handleMicToggle}
                  disabled={transcribing}
                >
                  {transcribing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Transcribing...
                    </>
                  ) : recorder.recording ? (
                    <>
                      <Square className="h-3.5 w-3.5" /> Stop
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" /> Voice
                    </>
                  )}
                </Button>
              </div>
              <Textarea
                autoFocus
                rows={3}
                value={brief}
                placeholder="e.g. Remind them the Inner Circle call is tomorrow at 7pm and I'd love for them to join."
                onChange={(e) => setBrief(e.target.value)}
              />
              {recorder.recording && (
                <p className="mt-1 text-xs text-primary">
                  Listening... click Stop when you're done speaking.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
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
              <Button
                type="button"
                variant="secondary"
                className="gap-2"
                onClick={handleGenerate}
                disabled={generating || saving}
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Generate
                  </>
                )}
              </Button>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="block text-sm font-medium">Message</label>
                {source === "gemini" && (
                  <Badge variant="secondary">AI generated</Badge>
                )}
                {source === "mock" && (
                  <Badge variant="outline">Sample (no API key set)</Badge>
                )}
              </div>
              <Textarea
                rows={6}
                value={result}
                placeholder="Your message appears here — or type your own. Wrap words in *asterisks* to bold them in WhatsApp."
                onChange={(e) => setResult(e.target.value)}
              />
            </div>

            {/* Optional links, pre-filled from last time. */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                  <Video className="h-3.5 w-3.5 text-muted-foreground" />
                  Zoom link
                </label>
                <Input
                  type="text"
                  inputMode="url"
                  value={zoomLink}
                  placeholder="https://zoom.us/j/..."
                  onChange={(e) => setZoomLink(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                  <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                  Payment link
                </label>
                <Input
                  type="text"
                  inputMode="url"
                  value={paymentLink}
                  placeholder="https://..."
                  onChange={(e) => setPaymentLink(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Links are pre-filled from your last message here. Leave them to
              reuse, edit to change, or clear to omit.
            </p>

            {/* Optional image — the message becomes its caption when shared. */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Image (optional)
              </label>
              {imageUrl ? (
                <div className="relative inline-block">
                  <img
                    src={imageUrl}
                    alt="Attachment preview"
                    className="max-h-40 rounded-md border"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    aria-label="Remove image"
                    className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground shadow"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={imageBusy}
                >
                  {imageBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-4 w-4" /> Add image
                    </>
                  )}
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                The message becomes this image's caption when shared. Large
                photos are resized automatically.
              </p>
            </div>

            {/* Live preview of exactly what will be saved & copied. */}
            {hasLinks && result.trim() && (
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Preview (what gets sent)
                </label>
                <div className="whitespace-pre-wrap break-words rounded-md border bg-muted/40 p-3 text-sm">
                  {finalPreview}
                </div>
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving || generating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || generating}>
              {saving ? "Saving..." : "Save message"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
