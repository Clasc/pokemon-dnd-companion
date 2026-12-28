import { POKEMON_TYPE_SET } from "@/data/pokemonTypes";
import type { PokemonType } from "@/types/pokemon";
import { formatName, normalizeLookup } from "@/utils/format";

const API_BASE = "https://pokeapi.co/api/v2";
const CACHE_PREFIX = "pokeapi-cache:v1:";
const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface NamedResource {
  id: number;
  slug: string;
  label: string;
}

export interface SpeciesDetails {
  id: number;
  slug: string;
  label: string;
  type1?: PokemonType;
  type2?: PokemonType;
  spriteUrl: string;
}

export interface MoveDetails {
  id: number;
  slug: string;
  label: string;
  pp: number;
}

export interface LearnableMoveResource extends NamedResource {
  /** 0 = level-up, 1 = machine/TM, 2 = other (tutor, egg, etc.). */
  methodRank: number;
  /** Representative highest level-up level across versions (0 for non-level-up). */
  levelLearnedAt: number;
}

interface CacheEnvelope<T> {
  t: number;
  v: T;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

export function getPixelSpriteUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

function idFromUrl(url: string): number {
  const parts = url.split("/").filter(Boolean);
  const last = parts[parts.length - 1];
  const n = Number(last);
  return Number.isFinite(n) ? n : 0;
}

function getLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readCacheEntry<T>(key: string): CacheEnvelope<T> | null {
  const mem = memoryCache.get(key) as CacheEnvelope<T> | undefined;
  if (mem) return mem;
  const storage = getLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.t !== "number" || parsed.v === undefined) return null;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCacheEntry<T>(key: string, value: T): void {
  const entry: CacheEnvelope<T> = { t: Date.now(), v: value };
  memoryCache.set(key, entry);
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Quota / private-mode errors fall back to memory cache only — never break forms.
  }
}

export interface CachedLoadOptions<T = unknown> {
  ttlMs?: number;
  /** Called with fresh data when a stale cached value is revalidated in the background. */
  onRevalidated?: (data: T) => void;
}

/**
 * SWR-style loader:
 *  - Fresh cache hit (< ttl): returns cached data with zero network requests.
 *  - Stale cache hit: returns cached data immediately and revalidates in background (deduped).
 *  - No cache: fetches once (deduping concurrent callers), caches result, resolves.
 *  - Offline / network failure with any cache present: resolves cached data.
 */
export function loadCachedResource<T>(
  key: string,
  loader: () => Promise<T>,
  options: CachedLoadOptions<T> = {},
): Promise<T> {
  const ttl = options.ttlMs ?? DEFAULT_TTL_MS;
  const cached = readCacheEntry<T>(key);
  const now = Date.now();

  const doFetch = (): Promise<T> => {
    const existing = inFlight.get(key) as Promise<T> | undefined;
    if (existing) return existing;

    const promise = loader()
      .then((data) => {
        writeCacheEntry(key, data);
        return data;
      })
      .finally(() => {
        inFlight.delete(key);
      });

    inFlight.set(key, promise);
    return promise;
  };

  if (cached) {
    const isFresh = now - cached.t < ttl;
    if (isFresh) return Promise.resolve(cached.v);

    // Stale-while-revalidate: refresh in background for next open / subscribed listener.
    doFetch()
      .then((fresh) => {
        options.onRevalidated?.(fresh);
      })
      .catch(() => {
        // Keep showing stale cached data offline.
      });

    return Promise.resolve(cached.v);
  }

  return doFetch();
}

export function clearPokeapiCache(): void {
  memoryCache.clear();
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) toRemove.push(k);
    }
    toRemove.forEach((k) => storage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`PokeAPI request failed (${res.status})`);
  return res.json();
}

interface ListResponse {
  results?: Array<{ name: string; url: string }>;
}

function mapNamedList(data: unknown): NamedResource[] {
  const results = (data as ListResponse | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: NamedResource[] = [];
  for (const r of results) {
    if (!r || typeof r.name !== "string") continue;
    const id = idFromUrl(r.url ?? "");
    if (!id) continue;
    out.push({ id, slug: r.name, label: formatName(r.name) });
  }
  out.sort((a, b) => a.label.localeCompare(b.label));
  return out;
}

export async function loadSpeciesList(
  onRevalidated?: (list: NamedResource[]) => void,
): Promise<NamedResource[]> {
  // limit=2000 covers all ~1025 species (old limit=1000 silently dropped the tail of Gen 9).
  return loadCachedResource(
    "species-list",
    async () => mapNamedList(await fetchJson(`${API_BASE}/pokemon-species?limit=2000`)),
    { onRevalidated },
  );
}

export async function loadMoveList(
  onRevalidated?: (list: NamedResource[]) => void,
): Promise<NamedResource[]> {
  return loadCachedResource(
    "move-list",
    async () => mapNamedList(await fetchJson(`${API_BASE}/move?limit=2000`)),
    { onRevalidated },
  );
}

export async function loadItemList(
  onRevalidated?: (list: NamedResource[]) => void,
): Promise<NamedResource[]> {
  return loadCachedResource(
    "item-list",
    async () => mapNamedList(await fetchJson(`${API_BASE}/item?limit=2000`)),
    { onRevalidated },
  );
}

export async function loadSpeciesDetails(idOrSlug: number | string): Promise<SpeciesDetails> {
  const key = `species:${idOrSlug}`;
  return loadCachedResource(key, async () => {
    const raw = (await fetchJson(`${API_BASE}/pokemon/${idOrSlug}/`)) as Record<string, unknown>;
    const id = typeof raw.id === "number" ? raw.id : Number(idOrSlug);
    const slug = typeof raw.name === "string" ? raw.name : String(idOrSlug);
    const typesRaw = Array.isArray(raw.types) ? raw.types : [];
    const sorted = typesRaw
      .slice()
      .sort((a, b) => Number((a as { slot?: number }).slot ?? 0) - Number((b as { slot?: number }).slot ?? 0))
      .map((t) => String((t as { type?: { name?: string } }).type?.name ?? "").toLowerCase())
      .filter((t): t is PokemonType => POKEMON_TYPE_SET.has(t));

    const sprites = raw.sprites as Record<string, unknown> | undefined;
    const frontDefault = typeof sprites?.front_default === "string" ? sprites.front_default : null;

    return {
      id,
      slug,
      label: formatName(slug),
      type1: sorted[0],
      type2: sorted[1],
      spriteUrl: frontDefault || getPixelSpriteUrl(id),
    } satisfies SpeciesDetails;
  });
}

export async function loadMoveDetails(idOrSlug: number | string): Promise<MoveDetails> {
  const key = `move:${idOrSlug}`;
  return loadCachedResource(key, async () => {
    const raw = (await fetchJson(`${API_BASE}/move/${idOrSlug}/`)) as Record<string, unknown>;
    const slug = typeof raw.name === "string" ? raw.name : String(idOrSlug);
    const id = typeof raw.id === "number" ? raw.id : Number(idOrSlug);
    const pp = typeof raw.pp === "number" && raw.pp > 0 ? Math.round(raw.pp) : 10;
    return { id, slug, label: formatName(slug), pp } satisfies MoveDetails;
  });
}

interface RawVersionGroupDetail {
  level_learned_at?: unknown;
  move_learn_method?: { name?: unknown } | null;
}

interface RawPokemonMoveEntry {
  move?: { name?: unknown; url?: unknown } | null;
  version_group_details?: RawVersionGroupDetail[] | null;
}

/**
 * Maps PokeAPI `/pokemon/{id}/` moves to deduplicated, ranked suggestions:
 * level-up moves first (stronger/higher-level moves ahead of basic Lv 0 moves),
 * then TM/machine moves, then tutor/egg/other moves, alphabetical within ties.
 */
export function mapLearnableMoves(data: unknown): LearnableMoveResource[] {
  const rawMoves = Array.isArray((data as { moves?: unknown } | null)?.moves)
    ? ((data as { moves: RawPokemonMoveEntry[] }).moves)
    : [];
  const out: LearnableMoveResource[] = [];
  const seenIds = new Set<number>();

  for (const entry of rawMoves) {
    const slug = typeof entry?.move?.name === "string" ? entry.move.name.trim() : "";
    const url = typeof entry?.move?.url === "string" ? entry.move.url : "";
    if (!slug || !url) continue;
    const id = idFromUrl(url);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const details = Array.isArray(entry.version_group_details) ? entry.version_group_details : [];
    let hasLevelUp = false;
    let maxLevel = 0;
    let hasMachine = false;
    for (const d of details) {
      const method = typeof d?.move_learn_method?.name === "string" ? d.move_learn_method.name : "";
      const lvl = typeof d?.level_learned_at === "number" && Number.isFinite(d.level_learned_at) ? d.level_learned_at : 0;
      if (method === "level-up") {
        hasLevelUp = true;
        if (lvl > maxLevel) maxLevel = lvl;
      } else if (method === "machine") {
        hasMachine = true;
      }
    }

    out.push({
      id,
      slug,
      label: formatName(slug),
      methodRank: hasLevelUp ? 0 : hasMachine ? 1 : 2,
      levelLearnedAt: hasLevelUp ? maxLevel : 0,
    });
  }

  out.sort(
    (a, b) =>
      a.methodRank - b.methodRank ||
      b.levelLearnedAt - a.levelLearnedAt ||
      a.label.localeCompare(b.label),
  );
  return out;
}

export async function loadPokemonMoves(
  idOrSlug: number | string,
  onRevalidated?: (moves: LearnableMoveResource[]) => void,
): Promise<LearnableMoveResource[]> {
  return loadCachedResource(
    `pokemon-moves:${idOrSlug}`,
    async () => mapLearnableMoves(await fetchJson(`${API_BASE}/pokemon/${idOrSlug}/`)),
    { onRevalidated },
  );
}

/** Pure ranked filter — exact > prefix > substring, case & hyphen/space insensitive. Sub-millisecond for 2k rows. */
export function filterNamedResources(
  list: NamedResource[],
  query: string,
  limit = 40,
): NamedResource[] {
  const q = normalizeLookup(query);
  if (!q) return list.slice(0, limit);

  const exact: NamedResource[] = [];
  const prefix: NamedResource[] = [];
  const substring: NamedResource[] = [];

  for (const item of list) {
    const norm = normalizeLookup(item.slug);
    const labelNorm = normalizeLookup(item.label);
    if (norm === q || labelNorm === q) exact.push(item);
    else if (norm.startsWith(q) || labelNorm.startsWith(q)) prefix.push(item);
    else if (norm.includes(q) || labelNorm.includes(q)) substring.push(item);
    if (exact.length >= limit) break;
  }

  return [...exact, ...prefix, ...substring].slice(0, limit);
}

export function findBestResourceMatch(list: NamedResource[], text: string): NamedResource | undefined {
  const q = normalizeLookup(text);
  if (!q) return undefined;
  return (
    list.find((i) => normalizeLookup(i.slug) === q || normalizeLookup(i.label) === q) ??
    filterNamedResources(list, text, 1)[0]
  );
}
