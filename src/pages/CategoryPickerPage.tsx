import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BookOpen,
  ChevronLeft,
  Folder,
  GraduationCap,
  Plus,
  Tag,
} from "lucide-react";

import type { Category, CategoryKind } from "@/types";
import { store } from "@/lib/store";
import { useAsync } from "@/hooks/useAsync";
import { categoryKindLabel } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { EntityCard } from "@/components/EntityCard";
import { CategoryFormDialog } from "@/components/CategoryFormDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

function kindIcon(kind: CategoryKind) {
  switch (kind) {
    case "workshop":
      return <BookOpen className="h-5 w-5" />;
    case "course":
      return <GraduationCap className="h-5 w-5" />;
    case "offer":
      return <Tag className="h-5 w-5" />;
    default:
      return <Folder className="h-5 w-5" />;
  }
}

export default function CategoryPickerPage() {
  const { coachId = "" } = useParams();
  const navigate = useNavigate();

  const { data: coaches } = useAsync(() => store.listCoaches(), []);
  const coach = coaches?.find((c) => c.id === coachId);

  const { data: categories, loading, error, reload } = useAsync(
    () => store.listCategories(coachId),
    [coachId]
  );

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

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
          <p className="text-sm text-muted-foreground">
            Pick a category — a workshop, course, offer, or anything else.
          </p>
        </div>
        <Button className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add category
        </Button>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && (
        <p className="text-sm text-destructive">
          Couldn't load categories: {error.message}
        </p>
      )}

      {categories && categories.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-muted-foreground">
            No categories yet. Add a workshop, course, or special offer.
          </p>
          <Button className="mt-4 gap-2" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add your first category
          </Button>
        </div>
      )}

      {categories && categories.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <EntityCard
              key={category.id}
              title={category.name}
              subtitle={categoryKindLabel(category.kind)}
              icon={kindIcon(category.kind)}
              onOpen={() =>
                navigate(`/coach/${coachId}/category/${category.id}`)
              }
              onEdit={() => setEditing(category)}
              onDelete={() => setDeleting(category)}
            />
          ))}
        </div>
      )}

      <CategoryFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add category"
        submitLabel="Add category"
        onSubmit={async (name, kind) => {
          await store.createCategory(coachId, name, kind);
          reload();
        }}
      />

      <CategoryFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Edit category"
        submitLabel="Save"
        initialName={editing?.name}
        initialKind={editing?.kind}
        onSubmit={async (name, kind) => {
          if (editing) {
            await store.updateCategory(editing.id, { name, kind });
            reload();
          }
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description="This also deletes its saved messages. This can't be undone."
        onConfirm={async () => {
          if (deleting) {
            await store.deleteCategory(deleting.id);
            reload();
          }
        }}
      />
    </main>
  );
}
