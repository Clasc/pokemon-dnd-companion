import fs from "node:fs";
import path from "node:path";
import { waitFor } from "@testing-library/react";
import { CloudSyncController } from "@/lib/cloud/syncController";
import type { CloudSaveDocument, CloudSaveGateway } from "@/lib/cloud/types";
import { clearUserLocalData } from "@/lib/cloud/localMirror";
import { useAppStore } from "@/store";
import { SAVE_SCHEMA_VERSION, normalizeSaveData } from "@/store/migrate";
import { makePokemon, makeTrainer } from "@/fixtures";
import type { SaveData } from "@/types/save";

type Listener = (doc: CloudSaveDocument | null) => void;

class FakeGateway implements CloudSaveGateway {
  docs = new Map<string, CloudSaveDocument>();
  listeners = new Map<string, Set<Listener>>();
  writeCount = 0;
  failFetch = false;
  failWrite = false;
  private writeSeq = 0;

  seed(userId: string, data: SaveData, revision = 1, clientId = "seed"): void {
    this.docs.set(userId, {
      userId,
      data: normalizeSaveData(data),
      schemaVersion: SAVE_SCHEMA_VERSION,
      revision,
      clientId,
      updatedAt: new Date().toISOString(),
    });
  }

  async fetchSave(userId: string): Promise<CloudSaveDocument | null> {
    if (this.failFetch) throw new Error("offline");
    return this.docs.get(userId) ?? null;
  }

  async writeSave(doc: CloudSaveDocument): Promise<void> {
    if (this.failWrite) throw new Error("write failed");
    this.writeCount += 1;
    const stored = { ...doc, data: normalizeSaveData(doc.data) };
    this.docs.set(doc.userId, stored);
    this.broadcast(doc.userId, stored);
  }

  subscribeSave(userId: string, onDoc: Listener): () => void {
    if (!this.listeners.has(userId)) this.listeners.set(userId, new Set());
    this.listeners.get(userId)!.add(onDoc);
    return () => {
      this.listeners.get(userId)?.delete(onDoc);
    };
  }

  emitExternal(userId: string, data: SaveData): void {
    const prev = this.docs.get(userId);
    const doc: CloudSaveDocument = {
      userId,
      data: normalizeSaveData(data),
      schemaVersion: SAVE_SCHEMA_VERSION,
      revision: (prev?.revision ?? 0) + 100,
      clientId: "other-device",
      updatedAt: new Date().toISOString(),
    };
    this.docs.set(userId, doc);
    // Simulate Firestore server echo AFTER write resolves (microtask/macrotask)
    setTimeout(() => this.broadcast(userId, doc), 0);
  }

  private broadcast(userId: string, doc: CloudSaveDocument): void {
    setTimeout(() => {
      for (const l of this.listeners.get(userId) ?? []) l(doc);
    }, 0);
  }
}

function setLegacyLocalStorage(data: SaveData) {
  window.localStorage.setItem("app-store", JSON.stringify({ state: data, version: SAVE_SCHEMA_VERSION }));
}

beforeEach(() => {
  window.localStorage.clear();
  useAppStore.getState().resetAll();
});

afterEach(() => {
  jest.restoreAllMocks();
});

const controllers: CloudSyncController[] = [];
function makeController(uid: string, gateway: FakeGateway, debounceMs = 15) {
  const c = new CloudSyncController({ userId: uid, gateway, debounceMs });
  controllers.push(c);
  return c;
}

afterEach(() => {
  while (controllers.length) controllers.pop()?.dispose();
});

describe("CloudSyncController — load & first-login import", () => {
  it("uses existing cloud document as source of truth over legacy localStorage", async () => {
    setLegacyLocalStorage({ trainer: makeTrainer({ name: "LocalOld", maxHP: 40 }), pokemonTeam: {} });
    const gw = new FakeGateway();
    gw.seed("u1", { trainer: makeTrainer({ name: "CloudNew", maxHP: 60 }), pokemonTeam: {} });

    const c = makeController("u1", gw);
    await c.start();

    expect(useAppStore.getState().trainer?.name).toBe("CloudNew");
    expect(c.getSnapshot().pendingImport).toBeNull();
    expect(c.getSnapshot().status).toBe("synced");
    expect(window.localStorage.getItem("cloud-mirror:u1")).not.toBeNull();
  });

  it("offers first-login import when cloud is empty and legacy local save is non-empty; imports on confirm", async () => {
    setLegacyLocalStorage({
      trainer: makeTrainer({ name: "Misty", maxHP: 55 }),
      pokemonTeam: { p1: makePokemon({ nickname: "Staryu" }) },
    });
    const gw = new FakeGateway();
    const c = makeController("u1", gw);
    await c.start();

    expect(c.getSnapshot().pendingImport?.trainer?.name).toBe("Misty");
    expect(gw.writeCount).toBe(0); // never silently writes before user chooses

    c.resolveImportChoice("import");
    await waitFor(() => expect(gw.docs.get("u1")?.data.trainer?.name).toBe("Misty"));
    expect(gw.docs.get("u1")?.data.pokemonTeam.p1.species).toBe("Pikachu");
    expect(c.getSnapshot().pendingImport).toBeNull();
  });

  it("starts fresh on user choice without touching unrelated cloud docs, and never re-prompts when cloud exists", async () => {
    setLegacyLocalStorage({ trainer: makeTrainer({ name: "LocalOnly" }), pokemonTeam: {} });
    const gw = new FakeGateway();
    const c1 = makeController("u1", gw);
    await c1.start();
    expect(c1.getSnapshot().pendingImport).not.toBeNull();
    c1.resolveImportChoice("fresh");
    await waitFor(() => expect(gw.writeCount).toBe(1));
    expect(useAppStore.getState().trainer).toBeNull();
    expect(gw.docs.get("u1")?.data.trainer).toBeNull();
    c1.dispose();

    // New login on same browser: cloud now exists and loads cleanly
    useAppStore.getState().createTrainer({ name: "ShouldBeReplacedByCloudEmpty" as string, maxHP: 40 });
    const c2 = makeController("u1", gw);
    await c2.start();
    expect(c2.getSnapshot().pendingImport).toBeNull();
    expect(useAppStore.getState().trainer).toBeNull();
  });

  it("skips prompt for an empty legacy local save", async () => {
    setLegacyLocalStorage({ trainer: null, pokemonTeam: {} });
    const gw = new FakeGateway();
    const c = makeController("u1", gw);
    await c.start();
    expect(c.getSnapshot().pendingImport).toBeNull();
  });
});

describe("CloudSyncController — sync loop, echoes & conflicts", () => {
  it("debounces rapid local edits into one cloud write and ignores its own snapshot echo", async () => {
    const gw = new FakeGateway();
    gw.seed("u1", { trainer: makeTrainer({ name: "Red", currentHP: 50, maxHP: 50 }), pokemonTeam: {} });
    const c = makeController("u1", gw, 20);
    await c.start();

    useAppStore.getState().modifyTrainerHP(-5);
    useAppStore.getState().modifyTrainerHP(-5);
    useAppStore.getState().modifyTrainerHP(-5);

    await waitFor(() => expect(gw.docs.get("u1")?.data.trainer?.currentHP).toBe(35));
    await new Promise((r) => setTimeout(r, 40));
    expect(gw.writeCount).toBe(1);
    expect(c.getSnapshot().externalUpdateCount).toBe(0);
    await waitFor(() => expect(c.getSnapshot().status).toBe("synced"));
  });

  it("applies external device changes and protects unpushed local edits", async () => {
    const gw = new FakeGateway();
    gw.seed("u1", { trainer: makeTrainer({ name: "Red", currentHP: 50, maxHP: 50 }), pokemonTeam: {} }, 1, "seed");
    const c = makeController("u1", gw, 80);
    await c.start();

    // External device heals to 45
    const fromRemote = useAppStore.getState().trainer!;
    gw.emitExternal("u1", { trainer: { ...fromRemote, currentHP: 45 }, pokemonTeam: {} });
    await waitFor(() => expect(useAppStore.getState().trainer?.currentHP).toBe(45));
    expect(c.getSnapshot().externalUpdateCount).toBe(1);

    // Local edit happens but is inside debounce window (not pushed yet); conflicting remote arrives -> local wins
    useAppStore.getState().setTrainerHP(22);
    gw.emitExternal("u1", { trainer: { ...fromRemote, currentHP: 38 }, pokemonTeam: {} });
    await waitFor(() => expect(gw.docs.get("u1")?.data.trainer?.currentHP).toBe(22));
    expect(useAppStore.getState().trainer?.currentHP).toBe(22);
  });
});

describe("CloudSyncController — offline mirror, logout & cross-account isolation", () => {
  it("falls back to per-user mirror offline and clears mirror on logout so another account never sees it", async () => {
    const gw = new FakeGateway();
    gw.seed("alice", { trainer: makeTrainer({ name: "Alice" }), pokemonTeam: {} });
    const c1 = makeController("alice", gw);
    await c1.start();
    expect(useAppStore.getState().trainer?.name).toBe("Alice");
    expect(window.localStorage.getItem("cloud-mirror:alice")).not.toBeNull();

    // Offline reload of Alice's session -> loads from her local mirror
    c1.dispose();
    gw.failFetch = true;
    const cOffline = makeController("alice", gw);
    await cOffline.start();
    expect(cOffline.getSnapshot().status).toBe("offline");
    expect(useAppStore.getState().trainer?.name).toBe("Alice");

    // Explicit sign out: clear local mirror + store
    cOffline.dispose();
    clearUserLocalData("alice");
    useAppStore.getState().resetAll();
    window.localStorage.removeItem("app-store");

    expect(window.localStorage.getItem("cloud-mirror:alice")).toBeNull();
    expect(window.localStorage.getItem("app-store")).toBeNull();

    // Bob signs in on the same browser (cloud empty) -> starts completely fresh
    gw.failFetch = false;
    const cBob = makeController("bob", gw);
    await cBob.start();
    expect(useAppStore.getState().trainer).toBeNull();
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(0);
  });

  it("recovers to synced status when a failed write is retried", async () => {
    const gw = new FakeGateway();
    gw.seed("u1", { trainer: makeTrainer({ name: "Red" }), pokemonTeam: {} });
    const c = makeController("u1", gw, 5);
    await c.start();

    gw.failWrite = true;
    useAppStore.getState().modifyTrainerHP(-3);
    await waitFor(() => expect(c.getSnapshot().status).toBe("error"));
    // Local mirror still holds the unacknowledged edit (currentHP 50 - 3 = 47)
    expect(window.localStorage.getItem("cloud-mirror:u1")).toContain('"currentHP":47');

    gw.failWrite = false;
    c.retrySync();
    await waitFor(() => expect(c.getSnapshot().status).toBe("synced"));
  });
});

describe("Firestore Security Rules contract", () => {
  it("restricts saves/{userId} strictly to owner and default-denies everything else", () => {
    const rules = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
    expect(rules).toContain("match /saves/{userId}");
    expect(rules).toContain("request.auth.uid == userId");
    expect(rules).toContain("request.resource.data.userId == userId");
    expect(rules).toContain("allow read, write: if false;");
  });
});
