import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * cn = "class names". Merges conditional classes (clsx) and then resolves
 * Tailwind conflicts (tailwind-merge). Example:
 *   cn("px-2", isActive && "bg-primary", "px-4")  ->  "bg-primary px-4"
 * (the later px-4 wins over px-2). Every shadcn component uses this.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
