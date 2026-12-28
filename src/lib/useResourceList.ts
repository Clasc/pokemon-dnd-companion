"use client";

import { useEffect, useState } from "react";
import {
  loadItemList,
  loadMoveList,
  loadSpeciesList,
  type NamedResource,
} from "@/lib/pokeapi";

export type ResourceKind = "species" | "move" | "item";

/**
 * Loads a PokeAPI name list via the shared SWR cache. Cached entries resolve immediately
 * and revalidate in the background. Never blocks form submission.
 */
export function useResourceList(kind: ResourceKind, enabled = true) {
  const [options, setOptions] = useState<NamedResource[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(false);

    const handleRevalidated = (list: NamedResource[]) => {
      if (!cancelled) setOptions(list);
    };

    const loadPromise =
      kind === "species"
        ? loadSpeciesList(handleRevalidated)
        : kind === "move"
          ? loadMoveList(handleRevalidated)
          : loadItemList(handleRevalidated);

    // If cache resolved immediately, options still arrive via promise microtask.
    loadPromise
      .then((list) => {
        if (!cancelled) {
          setOptions(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [kind, enabled]);

  return { options, loading, loadError };
}
