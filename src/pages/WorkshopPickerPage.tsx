import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronLeft, Plus } from "lucide-react";

import type { Workshop } from "@/types";
import { store } from "@/lib/store";
import { useAsync } from "@/hooks/useAsync";
import { Button } from "@/components/ui/button";
import { EntityCard } from "@/components/EntityCard";
import { NameFormDialog } from "@/components/NameFormDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export default function WorkshopPickerPage() {
  const { coachId = "" } = useParams();
  const navigate = useNavigate();

  // We load all coaches just to show this coach's name in the header.
  const { data: coaches } = useAsync(() => store.listCoaches(), []);
  const coach = coaches?.find((c) => c.id === coachId);

  const { data: workshops, loading, error, reload } = useAsync(
    () => store.listWorkshops(coachId),
    [coachId]
  );

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Workshop | null>(null);
  const [deleting, setDeleting] = useState<Workshop | null>(null);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <Button variant="ghost" size="sm" className="-ml-2 mb-4 gap-1" asChild>
        <Link to="/">
          <ChevronLeft className="h-4 w-4" /> All coaches
        </Link>
      </Button>

      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {coach ? coach.name : "Coach"}
          </h1>
          <p className="text-sm text-muted-foreground">Pick a workshop.</p>
        </div>
        <Button className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add workshop
        </Button>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && (
        <p className="text-sm text-destructive">
          Couldn't load workshops: {error.message}
        </p>
      )}

      {workshops && workshops.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-muted-foreground">No workshops yet.</p>
          <Button className="mt-4 gap-2" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add your first workshop
          </Button>
        </div>
      )}

      {workshops && workshops.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {workshops.map((workshop) => (
            <EntityCard
              key={workshop.id}
              title={workshop.name}
              icon={<BookOpen className="h-5 w-5" />}
              onOpen={() =>
                navigate(`/coach/${coachId}/workshop/${workshop.id}`)
              }
              onEdit={() => setEditing(workshop)}
              onDelete={() => setDeleting(workshop)}
            />
          ))}
        </div>
      )}

      <NameFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add workshop"
        label="Workshop name"
        placeholder="e.g. Weekend Bootcamp"
        submitLabel="Add workshop"
        onSubmit={async (name) => {
          await store.createWorkshop(coachId, name);
          reload();
        }}
      />

      <NameFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Rename workshop"
        label="Workshop name"
        initialValue={editing?.name}
        submitLabel="Save"
        onSubmit={async (name) => {
          if (editing) {
            await store.renameWorkshop(editing.id, name);
            reload();
          }
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "workshop"}?`}
        description="This also deletes its saved messages. This can't be undone."
        onConfirm={async () => {
          if (deleting) {
            await store.deleteWorkshop(deleting.id);
            reload();
          }
        }}
      />
    </main>
  );
}
