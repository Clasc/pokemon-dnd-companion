import type { SaveData } from "@/types/save";

export interface CloudSaveDocument {
  userId: string;
  data: SaveData;
  schemaVersion: number;
  revision: number;
  clientId: string;
  updatedAt: string;
}

export interface CloudSaveGateway {
  fetchSave(userId: string): Promise<CloudSaveDocument | null>;
  writeSave(doc: CloudSaveDocument): Promise<void>;
  subscribeSave(
    userId: string,
    onDoc: (doc: CloudSaveDocument | null) => void,
    onError?: (error: unknown) => void,
  ): () => void;
}

export type CloudSyncStatus = "loading" | "syncing" | "synced" | "offline" | "error";
