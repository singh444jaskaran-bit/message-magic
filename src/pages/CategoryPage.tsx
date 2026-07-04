import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BookText,
  Check,
  ChevronLeft,
  Copy,
  MessageSquare,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";

import { store } from "@/lib/store";
import { useAsync } from "@/hooks/useAsync";
import { TONES } from "@/lib/tones";
import { categoryKindLabel } from "@/lib/categories";
import { shareMessage } from "@/lib/share";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ComposerDialog } from "@/components/ComposerDialog";
import { ReferenceDialog } from "@/components/ReferenceDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export default function CategoryPage() {
  const { coachId = "", categoryId = "" } = useParams();

  const { data: coaches } = useAsync(() => store.listCoaches(), []);
  const { data: categories } = useAsync(
    () => store.listCategories(coachId),
    [coachId]
  );
  const coach = coaches?.find((c) => c.id === coachId);
  const category = categories?.find((c) => c.id === categoryId);

  const { data: messages, loading, error, reload } = useAsync(
    () => store.listMessages(categoryId),
    [categoryId]
  );

  // "Last used" links: messages are newest-first, so the first match wins.
  const lastZoomLink = messages?.find((m) => m.zoomLink)?.zoomLink ?? "";
  const lastPaymentLink =
    messages?.find((m) => m.paymentLink)?.paymentLink ?? "";

  const [composeOpen, setComposeOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<{ id: string; text: string } | null>(
    null
  );

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(
        () => setCopiedId((current) => (current === id ? null : current)),
        1500
      );
    } catch {
      // Clipboard can be blocked (e.g. insecure context). Fail quietly.
    }
  }

  function flashShareNote(id: string, text: string) {
    if (!text) return;
    setShareNote({ id, text });
    window.setTimeout(
      () => setShareNote((current) => (current?.id === id ? null : current)),
      2500
    );
  }

  async function handleShare(id: string, text: string, imageUrl?: string) {
    try {
      const outcome = await shareMessage({ text, imageUrl });
      const note: Record<typeof outcome, string> = {
        shared: "Shared!",
        "share-cancelled": "",
        copied: "Caption copied",
        downloaded: "Image downloaded + caption copied",
        "downloaded-no-copy": "Image downloaded",
        failed: "Couldn't copy — please copy manually",
      };
      flashShareNote(id, note[outcome]);
    } catch {
      flashShareNote(id, "Couldn't share.");
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-4 py-10">
      <Button variant="ghost" size="sm" className="-ml-2 mb-4 gap-1" asChild>
        <Link to={`/coach/${coachId}`}>
          <ChevronLeft className="h-4 w-4" /> Categories
        </Link>
      </Button>

      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{coach?.name}</p>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {category ? category.name : "Category"}
            </h1>
            {category && (
              <Badge variant="secondary">
                {categoryKindLabel(category.kind)}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setReferenceOpen(true)}
          >
            <BookText className="h-4 w-4" /> Add past message
          </Button>
          <Button className="gap-2" onClick={() => setComposeOpen(true)}>
            <Plus className="h-4 w-4" /> New message
          </Button>
        </div>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && (
        <p className="text-sm text-destructive">
          Couldn't load messages: {error.message}
        </p>
      )}

      {messages && messages.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-60" />
          No messages yet. Click <span className="font-medium">New message</span>{" "}
          to generate one, or <span className="font-medium">Add past message</span>{" "}
          to teach the AI your voice.
        </div>
      )}

      {messages && messages.length > 0 && (
        <ul className="space-y-3">
          {messages.map((message) => {
            const tone = TONES.find((t) => t.value === message.tone);
            return (
              <li key={message.id}>
                <Card>
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {tone?.label ?? message.tone}
                        </Badge>
                        {message.origin === "reference" && (
                          <Badge variant="outline">Reference</Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(message.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {message.imageUrl && (
                      <img
                        src={message.imageUrl}
                        alt="Attached"
                        className="mb-3 max-h-56 rounded-md border object-contain"
                      />
                    )}
                    {/* Plain text, whitespace preserved - never dangerouslySetInnerHTML. */}
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {message.text}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleCopy(message.id, message.text)}
                      >
                        {copiedId === message.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </Button>
                      {message.imageUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() =>
                            handleShare(
                              message.id,
                              message.text,
                              message.imageUrl
                            )
                          }
                        >
                          <Share2 className="h-3.5 w-3.5" /> Share
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-destructive"
                        onClick={() => setDeletingId(message.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                      {shareNote?.id === message.id && (
                        <span className="text-xs text-muted-foreground">
                          {shareNote.text}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <ComposerDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        coachName={coach?.name ?? ""}
        categoryName={category?.name ?? ""}
        categoryKind={category?.kind ?? "other"}
        examples={(messages ?? []).map((m) => m.text)}
        lastZoomLink={lastZoomLink}
        lastPaymentLink={lastPaymentLink}
        onSave={async ({ text, tone, zoomLink, paymentLink, imageUrl }) => {
          await store.createMessage({
            categoryId,
            text,
            tone,
            origin: "composed",
            zoomLink,
            paymentLink,
            imageUrl,
          });
          reload();
        }}
      />

      <ReferenceDialog
        open={referenceOpen}
        onOpenChange={setReferenceOpen}
        onSave={async (text, tone) => {
          await store.createMessage({
            categoryId,
            text,
            tone,
            origin: "reference",
          });
          reload();
        }}
      />

      <ConfirmDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && setDeletingId(null)}
        title="Delete this message?"
        description="This can't be undone."
        onConfirm={async () => {
          if (deletingId) {
            await store.deleteMessage(deletingId);
            reload();
          }
        }}
      />
    </main>
  );
}
