import { useSyncExternalStore } from "react";
import { useAppStore } from "./index";

function subscribe(onStoreChange: () => void): () => void {
  const unsubFinish = useAppStore.persist.onFinishHydration(onStoreChange);
  const unsubHydrate = useAppStore.persist.onHydrate(onStoreChange);
  return () => {
    unsubFinish();
    unsubHydrate();
  };
}

export function useHasHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}
