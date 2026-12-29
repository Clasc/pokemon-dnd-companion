import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { SAVE_SCHEMA_VERSION, normalizeSaveData } from "@/store/migrate";
import { getFirestoreDb } from "@/lib/firebase/client";
import type { CloudSaveDocument, CloudSaveGateway } from "./types";

const COLLECTION = "saves";

function parseCloudDoc(raw: unknown, expectedUserId: string): CloudSaveDocument | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const userId = typeof r.userId === "string" ? r.userId : expectedUserId;
  if (userId !== expectedUserId) return null;
  return {
    userId,
    data: normalizeSaveData(r.data),
    schemaVersion: typeof r.schemaVersion === "number" ? r.schemaVersion : SAVE_SCHEMA_VERSION,
    revision: typeof r.revision === "number" && Number.isFinite(r.revision) ? r.revision : 0,
    clientId: typeof r.clientId === "string" ? r.clientId : "",
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : "",
  };
}

export function createFirestoreGateway(): CloudSaveGateway {
  const colPath = (userId: string) => doc(getFirestoreDb(), COLLECTION, userId);

  return {
    async fetchSave(userId) {
      const snap = await getDoc(colPath(userId));
      if (!snap.exists()) return null;
      return parseCloudDoc(snap.data(), userId);
    },

    async writeSave(cloudDoc) {
      // Persist only our canonical fields — never spread arbitrary client properties into Firestore.
      await setDoc(
        colPath(cloudDoc.userId),
        {
          userId: cloudDoc.userId,
          data: normalizeSaveData(cloudDoc.data),
          schemaVersion: SAVE_SCHEMA_VERSION,
          revision: cloudDoc.revision,
          clientId: cloudDoc.clientId,
          updatedAt: cloudDoc.updatedAt,
        },
        { merge: false },
      );
    },

    subscribeSave(userId, onDoc, onError) {
      return onSnapshot(
        colPath(userId),
        (snap) => {
          if (!snap.exists()) {
            onDoc(null);
            return;
          }
          onDoc(parseCloudDoc(snap.data(), userId));
        },
        (err) => {
          onError?.(err);
        },
      );
    },
  };
}
