import type { CategoryKind } from "@/types";

/**
 * The kinds a category can be. Kept in one place so the picker UI and the AI
 * prompt share the exact same list. The `hint` shows in the dropdown; the
 * `label` shows as a badge.
 */
export const CATEGORY_KINDS: {
  value: CategoryKind;
  label: string;
  hint: string;
}[] = [
  { value: "workshop", label: "Workshop", hint: "A class or live session" },
  { value: "course", label: "Course", hint: "A multi-part program" },
  { value: "offer", label: "Special Offer", hint: "A promo, deal or launch" },
  { value: "other", label: "Other", hint: "Anything else" },
];

export const DEFAULT_CATEGORY_KIND: CategoryKind = "workshop";

export function categoryKindLabel(kind: CategoryKind): string {
  return CATEGORY_KINDS.find((k) => k.value === kind)?.label ?? kind;
}
