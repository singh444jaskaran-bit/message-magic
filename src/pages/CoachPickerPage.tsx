import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Plus, Sparkles, User } from "lucide-react";

import type { Coach } from "@/types";
import { store } from "@/lib/store";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { EntityCard } from "@/components/EntityCard";
import { NameFormDialog } from "@/components/NameFormDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export default function CoachPickerPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: coaches, loading, error, reload } = useAsync(
    () => store.listCoaches(),
    []
  );

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Coach | null>(null);
  const [deleting, setDeleting] = useState<Coach | null>(null);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Signed in as{" "}
          <span className="font-medium text-foreground">
            {user?.displayName}
          </span>
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5"
          onClick={() => signOut()}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>

      <header className="mb-8 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Message Magic</h1>
            <p className="text-sm text-muted-foreground">Choose a coach to start.</p>
          </div>
        </div>
        <Button className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add coach
        </Button>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && (
        <p className="text-sm text-destructive">
          Couldn't load coaches: {error.message}
        </p>
      )}

      {coaches && coaches.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-muted-foreground">No coaches yet.</p>
          <Button className="mt-4 gap-2" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add your first coach
          </Button>
        </div>
      )}

      {coaches && coaches.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {coaches.map((coach) => (
            <EntityCard
              key={coach.id}
              title={coach.name}
              icon={<User className="h-5 w-5" />}
              onOpen={() => navigate(`/coach/${coach.id}`)}
              onEdit={() => setEditing(coach)}
              onDelete={() => setDeleting(coach)}
            />
          ))}
        </div>
      )}

      <NameFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add coach"
        label="Coach name"
        placeholder="e.g. Priya"
        submitLabel="Add coach"
        onSubmit={async (name) => {
          await store.createCoach(name);
          reload();
        }}
      />

      <NameFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Rename coach"
        label="Coach name"
        initialValue={editing?.name}
        submitLabel="Save"
        onSubmit={async (name) => {
          if (editing) {
            await store.renameCoach(editing.id, name);
            reload();
          }
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "coach"}?`}
        description="This also deletes all their workshops and saved messages. This can't be undone."
        onConfirm={async () => {
          if (deleting) {
            await store.deleteCoach(deleting.id);
            reload();
          }
        }}
      />
    </main>
  );
}
