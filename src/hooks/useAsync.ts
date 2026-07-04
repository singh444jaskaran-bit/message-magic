import { useCallback, useEffect, useState } from "react";

/**
 * Runs an async function and tracks its lifecycle so screens can render
 * loading / error / empty / success states without repeating boilerplate.
 *
 * Usage:
 *   const { data, loading, error, reload } = useAsync(
 *     () => store.listCoaches(),
 *     []                       // re-run when these values change
 *   );
 *   // call reload() after a create/delete to refresh the list
 *
 * Note: `fn` is intentionally NOT in the dependency array. Callers pass a
 * fresh arrow function every render, which would loop forever. Instead we
 * re-run when the caller's `deps` change (or when reload() bumps an internal
 * counter). The effect always closes over the latest `fn`.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  useEffect(() => {
    // Guard against a race: if the component re-runs this effect (or unmounts)
    // before the promise resolves, we ignore the stale result.
    let cancelled = false;

    setLoading(true);
    setError(null);

    fn()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // We deliberately manage dependencies by hand — see the doc comment above.
  }, [...deps, reloadCount]);

  return { data, loading, error, reload };
}
