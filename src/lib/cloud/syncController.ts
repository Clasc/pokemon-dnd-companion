import type { SaveData } from "@/types/save";
import { createId } from "@/utils/id";
import { SAVE_SCHEMA_VERSION, normalizeSaveData } from "@/store/migrate";
import { useAppStore } from "@/store";
import {
  hasPromptedImport,
  markPromptedImport,
  mirrorActiveStoreToUser,
  readLegacySaveData,
  readUserMirror,
} from "./localMirror";
import type { CloudSaveDocument, CloudSaveGateway, CloudSyncStatus } from "./types";

export interface CloudSyncSnapshot {
  status: CloudSyncStatus;
  pendingImport: SaveData | null;
  /** Increments whenever an external device's change is applied from the cloud. */
  externalUpdateCount: number;
}

export interface CloudSyncControllerOptions {
  userId: string;
  gateway: CloudSaveGateway;
  debounceMs?: number;
  clientId?: string;
}

/**
 * Coordinates one signed-in Google user's Zustand state with their single Firestore document
 * (`saves/{uid}`) and their per-user localStorage offline mirror (`cloud-mirror:{uid}`).
 *
 * Uses the REAL `useAppStore` and an injected `CloudSaveGateway` so tests run against the real
 * store with a deterministic in-memory gateway (no store mocks, no Firebase env needed).
 */
export class CloudSyncController {
  private readonly userId: string;
  private readonly gateway: CloudSaveGateway;
  private readonly debounceMs: number;
  private readonly clientId: string;

  private snapshot: CloudSyncSnapshot = {
    status: "loading",
    pendingImport: null,
    externalUpdateCount: 0,
  };
  private readonly listeners = new Set<() => void>();

  private started = false;
  private disposed = false;
  private unsubscribeStore: (() => void) | null = null;
  private unsubscribeCloud: (() => void) | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private windowListenersAttached = false;

  private revision = 0;
  private lastSentRevision = 0;
  private ackedRevision = 0;
  /** Last JSON passed to writeSave (in-flight dedup). */
  private lastKnownJson = "";
  /** Last JSON confirmed persisted by cloud (fetched or acknowledged write) — dirty checks compare against this. */
  private lastAckedJson = "";

  constructor(options: CloudSyncControllerOptions) {
    this.userId = options.userId;
    this.gateway = options.gateway;
    this.debounceMs = options.debounceMs ?? 600;
    this.clientId = options.clientId ?? createId();
  }

  getSnapshot = (): CloudSyncSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private patch(partial: Partial<CloudSyncSnapshot>): void {
    let changed = false;
    for (const key of Object.keys(partial) as Array<keyof CloudSyncSnapshot>) {
      if (this.snapshot[key] !== partial[key]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of Array.from(this.listeners)) listener();
  }

  private isOnline(): boolean {
    if (typeof navigator === "undefined" || typeof navigator.onLine !== "boolean") return true;
    return navigator.onLine;
  }

  private getStoreSlice(): SaveData {
    const s = useAppStore.getState();
    return normalizeSaveData({
      trainer: s.trainer,
      pokemonTeam: s.pokemonTeam,
      activePokemonId: s.activePokemonId,
    });
  }

  private sliceJson(): string {
    return JSON.stringify(this.getStoreSlice());
  }

  private applyToStore(data: SaveData): void {
    useAppStore.getState().importSaveData(data);
    mirrorActiveStoreToUser(this.userId);
    this.lastKnownJson = this.sliceJson();
    this.lastAckedJson = this.lastKnownJson;
  }

  async start(): Promise<void> {
    if (this.started || this.disposed) return;
    this.started = true;

    // Capture legacy local save BEFORE touching store or localStorage.
    const legacy = readLegacySaveData();

    let cloud: CloudSaveDocument | null;
    try {
      cloud = await this.gateway.fetchSave(this.userId);
    } catch {
      this.startFromOfflineFallback(legacy);
      return;
    }
    if (this.disposed) return;

    if (cloud) {
      this.applyToStore(cloud.data);
      this.ackedRevision = cloud.revision;
      this.revision = Math.max(this.revision, cloud.revision);
      this.patch({ status: this.isOnline() ? "synced" : "offline", pendingImport: null });
      this.attachListeners();
      return;
    }

    // Cloud has no save yet.
    if (legacy && !hasPromptedImport(this.userId)) {
      useAppStore.getState().importSaveData(legacy);
      this.patch({ status: this.isOnline() ? "synced" : "offline", pendingImport: legacy });
      return;
    }

    // Start a fresh save in the user's account (clean state, never another account's leftover).
    useAppStore.getState().resetAll();
    mirrorActiveStoreToUser(this.userId);
    this.lastKnownJson = this.sliceJson();
    this.lastAckedJson = this.lastKnownJson;
    this.patch({ status: this.isOnline() ? "syncing" : "offline", pendingImport: null });
    this.attachListeners();
    void this.flushPush(true);
  }

  private startFromOfflineFallback(legacy: SaveData | null): void {
    const mirror = readUserMirror(this.userId);
    if (mirror) {
      this.applyToStore(mirror);
      this.patch({ status: "offline", pendingImport: null });
      this.attachListeners();
      return;
    }

    if (legacy && !hasPromptedImport(this.userId)) {
      useAppStore.getState().importSaveData(legacy);
      this.patch({ status: "offline", pendingImport: legacy });
      return;
    }

    useAppStore.getState().resetAll();
    mirrorActiveStoreToUser(this.userId);
    this.lastKnownJson = this.sliceJson();
    this.lastAckedJson = this.lastKnownJson;
    this.patch({ status: "offline", pendingImport: null });
    this.attachListeners();
  }

  resolveImportChoice(choice: "import" | "fresh"): void {
    const pending = this.snapshot.pendingImport;
    if (!pending || this.disposed) return;
    markPromptedImport(this.userId);

    if (choice === "import") {
      this.applyToStore(pending);
    } else {
      useAppStore.getState().resetAll();
      mirrorActiveStoreToUser(this.userId);
      this.lastKnownJson = this.sliceJson();
    }
    this.patch({ pendingImport: null });
    if (!this.unsubscribeStore) this.attachListeners();
    void this.flushPush(true);
  }

  private attachListeners(): void {
    if (this.disposed) return;
    if (!this.unsubscribeStore) {
      this.unsubscribeStore = useAppStore.subscribe((state, prev) => {
        if (
          state.trainer !== prev.trainer ||
          state.pokemonTeam !== prev.pokemonTeam ||
          state.activePokemonId !== prev.activePokemonId
        ) {
          this.onLocalEdit();
        }
      });
    }
    if (!this.unsubscribeCloud) {
      this.unsubscribeCloud = this.gateway.subscribeSave(
        this.userId,
        (doc) => {
          if (doc) this.handleIncoming(doc);
        },
        () => {
          if (!this.disposed && this.isOnline()) this.patch({ status: "error" });
        },
      );
    }
    if (!this.windowListenersAttached && typeof window !== "undefined") {
      window.addEventListener("online", this.handleOnline);
      window.addEventListener("offline", this.handleOffline);
      this.windowListenersAttached = true;
    }
  }

  private onLocalEdit(): void {
    if (this.disposed || this.snapshot.pendingImport) return;
    mirrorActiveStoreToUser(this.userId);
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.flushPush();
    }, this.debounceMs);
  }

  async flushPush(force = false): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.disposed || !this.started || this.snapshot.pendingImport) return;

    const data = this.getStoreSlice();
    const json = JSON.stringify(data);
    if (!force && json === this.lastKnownJson) {
      if (json === this.lastAckedJson) {
        this.patch({ status: this.isOnline() ? "synced" : "offline" });
      }
      return;
    }

    this.lastKnownJson = json;
    const revision = ++this.revision;
    this.lastSentRevision = revision;
    this.patch({ status: this.isOnline() ? "syncing" : "offline" });

    try {
      await this.gateway.writeSave({
        userId: this.userId,
        data,
        schemaVersion: SAVE_SCHEMA_VERSION,
        revision,
        clientId: this.clientId,
        updatedAt: new Date().toISOString(),
      });
      if (this.disposed) return;
      if (revision >= this.ackedRevision) {
        this.ackedRevision = revision;
        this.lastAckedJson = json;
      }
      if (this.lastSentRevision === revision && this.isOnline()) {
        if (this.sliceJson() === this.lastKnownJson) {
          this.patch({ status: "synced" });
        } else {
          // Newer local edits arrived while write was in flight — push them promptly.
          void this.flushPush();
        }
      }
    } catch {
      if (!this.disposed && this.isOnline()) {
        this.patch({ status: "error" });
      }
    }
  }

  private handleIncoming(doc: CloudSaveDocument): void {
    if (this.disposed || this.snapshot.pendingImport) return;

    const normalized = normalizeSaveData(doc.data);
    const incomingJson = JSON.stringify(normalized);
    this.revision = Math.max(this.revision, doc.revision);

    if (incomingJson === this.lastKnownJson) {
      if (this.lastAckedJson === incomingJson && this.isOnline()) {
        this.patch({ status: "synced" });
      }
      return;
    }

    // Local edits not yet acknowledged by cloud take precedence (never clobber live taps or failed writes).
    if (this.sliceJson() !== this.lastAckedJson) {
      void this.flushPush(true);
      return;
    }

    this.applyToStore(normalized);
    this.ackedRevision = Math.max(this.ackedRevision, doc.revision);
    this.patch({
      status: this.isOnline() ? "synced" : "offline",
      externalUpdateCount: this.snapshot.externalUpdateCount + 1,
    });
  }

  retrySync = (): void => {
    if (this.disposed || this.snapshot.pendingImport || !this.started) return;
    if (this.sliceJson() !== this.lastAckedJson) {
      void this.flushPush(true);
      return;
    }
    this.patch({ status: this.isOnline() ? "syncing" : "offline" });
    void this.gateway
      .fetchSave(this.userId)
      .then((cloud) => {
        if (this.disposed) return;
        if (cloud) {
          this.handleIncoming(cloud);
        } else {
          void this.flushPush(true);
        }
      })
      .catch(() => {
        if (!this.disposed) this.patch({ status: this.isOnline() ? "error" : "offline" });
      });
  };

  private handleOnline = (): void => {
    if (this.disposed) return;
    // Prefer immediate local push if local edits are ahead; otherwise reconcile from server.
    if (this.sliceJson() !== this.lastAckedJson) {
      void this.flushPush(true);
    } else {
      this.retrySync();
    }
  };

  private handleOffline = (): void => {
    if (!this.disposed) this.patch({ status: "offline" });
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.unsubscribeStore?.();
    this.unsubscribeCloud?.();
    this.unsubscribeStore = null;
    this.unsubscribeCloud = null;
    if (this.windowListenersAttached && typeof window !== "undefined") {
      window.removeEventListener("online", this.handleOnline);
      window.removeEventListener("offline", this.handleOffline);
      this.windowListenersAttached = false;
    }
    this.listeners.clear();
  }
}
