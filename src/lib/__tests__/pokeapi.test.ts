import {
  clearPokeapiCache,
  filterNamedResources,
  getPixelSpriteUrl,
  loadMoveDetails,
  loadPokemonMoves,
  loadSpeciesDetails,
  loadSpeciesList,
  mapLearnableMoves,
  type NamedResource,
} from "@/lib/pokeapi";

let fetchMock: jest.Mock;

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: () => Promise.resolve(data),
  } as unknown as Response;
}

function flushAsync(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

const SPECIES_KEY = "pokeapi-cache:v1:species-list";

beforeEach(() => {
  fetchMock = jest.fn();
  global.fetch = fetchMock as unknown as typeof fetch;
  clearPokeapiCache(); // module-level memory cache must never leak between tests
  window.localStorage.clear();
});

describe("loadSpeciesList", () => {
  it("requests limit=2000, maps slugs to title-case labels, sorts alphabetically, extracts ids", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        results: [
          { name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" },
          { name: "mr-mime", url: "https://pokeapi.co/api/v2/pokemon-species/122/" },
          { name: "bulbasaur", url: "https://pokeapi.co/api/v2/pokemon-species/1/" },
        ],
      }),
    );

    const list = await loadSpeciesList();

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/pokemon-species");
    expect(url).toContain("limit=2000");
    expect(url).not.toContain("limit=1000");

    expect(list.map((entry) => entry.label)).toEqual(["Bulbasaur", "Mr Mime", "Pikachu"]);
    expect(list.map((entry) => entry.id)).toEqual([1, 122, 25]);
    expect(list.find((entry) => entry.slug === "mr-mime")).toEqual({
      id: 122,
      slug: "mr-mime",
      label: "Mr Mime",
    });
    expect(list.find((entry) => entry.slug === "pikachu")?.id).toBe(25);
  });

  it("serves the second call from cache with only ONE fetch", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }] }),
    );

    const first = await loadSpeciesList();
    const second = await loadSpeciesList();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
  });

  it("dedupes concurrent callers into a single fetch (in-flight map)", async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const pendingA = loadSpeciesList();
    const pendingB = loadSpeciesList();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch?.(
      jsonResponse({ results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }] }),
    );
    const [a, b] = await Promise.all([pendingA, pendingB]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);
    expect(a).toHaveLength(1);
  });
});

describe("stale-while-revalidate", () => {
  function seedStaleCache(list: NamedResource[]): void {
    window.localStorage.setItem(
      SPECIES_KEY,
      JSON.stringify({ t: Date.now() - 8 * 24 * 60 * 60 * 1000, v: list }), // 8 days old (> 7d TTL)
    );
  }

  const staleList: NamedResource[] = [{ id: 1, slug: "old-mon", label: "Old Mon" }];

  it("resolves stale data immediately and revalidates in the background", async () => {
    clearPokeapiCache();
    seedStaleCache(staleList);
    fetchMock.mockResolvedValue(
      jsonResponse({ results: [{ name: "new-mon", url: "https://pokeapi.co/api/v2/pokemon-species/2/" }] }),
    );

    const onRevalidated = jest.fn();
    const list = await loadSpeciesList(onRevalidated);

    expect(list).toEqual(staleList); // stale value right away
    await flushAsync();
    expect(onRevalidated).toHaveBeenCalledTimes(1);
    expect(onRevalidated).toHaveBeenCalledWith([{ id: 2, slug: "new-mon", label: "New Mon" }]);

    // subsequent reads see the fresh value
    const fresh = await loadSpeciesList();
    expect(fresh[0].slug).toBe("new-mon");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps serving stale data when the background revalidation fails (offline)", async () => {
    clearPokeapiCache();
    seedStaleCache(staleList);
    fetchMock.mockRejectedValue(new Error("network offline"));

    const onRevalidated = jest.fn();
    const list = await loadSpeciesList(onRevalidated);

    expect(list).toEqual(staleList);
    await flushAsync();
    expect(onRevalidated).not.toHaveBeenCalled();
    expect(list).toEqual(staleList);
  });

  it("rejects cleanly with no cache and a failed network", async () => {
    fetchMock.mockRejectedValue(new Error("network offline"));
    await expect(loadSpeciesList()).rejects.toThrow("network offline");
  });
});

describe("loadSpeciesDetails", () => {
  it("sorts types by slot so type1 is always slot 1, even when listed second", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        id: 6,
        name: "charizard",
        types: [
          { slot: 2, type: { name: "flying" } },
          { slot: 1, type: { name: "fire" } },
        ],
        sprites: { front_default: "https://example.com/charizard.png" },
      }),
    );

    const details = await loadSpeciesDetails(6);
    expect(details.type1).toBe("fire");
    expect(details.type2).toBe("flying");
    expect(details.label).toBe("Charizard");
    expect(details.spriteUrl).toBe("https://example.com/charizard.png");
  });

  it("caches details so the same id is only fetched once", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        id: 25,
        name: "pikachu",
        types: [{ slot: 1, type: { name: "electric" } }],
        sprites: { front_default: "https://example.com/pikachu.png" },
      }),
    );

    const first = await loadSpeciesDetails(25);
    const second = await loadSpeciesDetails(25);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
    expect(first.type2).toBeUndefined();
  });

  it("falls back to the pixel sprite URL when sprites.front_default is null", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        id: 133,
        name: "eevee",
        types: [{ slot: 1, type: { name: "normal" } }],
        sprites: { front_default: null },
      }),
    );

    const details = await loadSpeciesDetails(133);
    expect(details.spriteUrl).toBe(getPixelSpriteUrl(133));
    expect(details.spriteUrl).toContain("133.png");
  });
});

describe("loadMoveDetails", () => {
  it("returns numeric pp and defaults to 10 when missing or 0", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ id: 52, name: "confusion", pp: 25 }))
      .mockResolvedValueOnce(jsonResponse({ id: 33, name: "tackle" }))
      .mockResolvedValueOnce(jsonResponse({ id: 99, name: "struggle", pp: 0 }));

    const withPp = await loadMoveDetails(52);
    expect(withPp.pp).toBe(25);
    expect(withPp.label).toBe("Confusion");

    const missingPp = await loadMoveDetails(33);
    expect(missingPp.pp).toBe(10);

    const zeroPp = await loadMoveDetails(99);
    expect(zeroPp.pp).toBe(10);

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("filterNamedResources", () => {
  const dex: NamedResource[] = [
    { id: 26, slug: "raichu", label: "Raichu" },
    { id: 172, slug: "pichu", label: "Pichu" },
    { id: 25, slug: "pikachu", label: "Pikachu" },
    { id: 785, slug: "tapu-koko", label: "Tapu Koko" },
    { id: 78, slug: "rapidash", label: "Rapidash" },
    { id: 122, slug: "mr-mime", label: "Mr Mime" },
    { id: 100, slug: "poke-ball", label: "Poke Ball" },
  ];

  it("matches spaces against hyphens: \"mr mime\" finds mr-mime, \"poke ball\" finds poke-ball", () => {
    expect(filterNamedResources(dex, "mr mime").map((r) => r.slug)).toEqual(["mr-mime"]);
    expect(filterNamedResources(dex, "mr-mime").map((r) => r.slug)).toEqual(["mr-mime"]);
    expect(filterNamedResources(dex, "poke ball").map((r) => r.slug)).toEqual(["poke-ball"]);
    expect(filterNamedResources(dex, "Poke Ball").map((r) => r.slug)).toEqual(["poke-ball"]);
  });

  it("ranks exact above prefix above substring", () => {
    const ranking = filterNamedResources(dex, "pi");
    expect(ranking.map((r) => r.slug)).toEqual(["pichu", "pikachu", "rapidash"]);
    expect(ranking.findIndex((r) => r.slug === "pichu")).toBeLessThan(
      ranking.findIndex((r) => r.slug === "rapidash"),
    );
    expect(ranking.some((r) => r.slug === "tapu-koko")).toBe(false);

    // pure substring matches keep list order and stay grouped
    expect(filterNamedResources(dex, "chu").map((r) => r.slug)).toEqual(["raichu", "pichu", "pikachu"]);
  });

  it("puts an exact match before prefix/substring matches regardless of list order", () => {
    const list: NamedResource[] = [
      { id: 30, slug: "pikachu-baby", label: "Pikachu Baby" },
      { id: 25, slug: "pikachu", label: "Pikachu" },
      { id: 31, slug: "pikachu-two", label: "Pikachu Two" },
    ];
    expect(filterNamedResources(list, "pikachu").map((r) => r.slug)).toEqual([
      "pikachu",
      "pikachu-baby",
      "pikachu-two",
    ]);
    expect(filterNamedResources(list, "pikachu")[0].id).toBe(25);
  });

  it("respects the limit and returns everything for an empty query", () => {
    expect(filterNamedResources(dex, "", 3)).toHaveLength(3);
    expect(filterNamedResources(dex, "i", 2)).toHaveLength(2);
    expect(filterNamedResources(dex, "i", 2).map((r) => r.slug)).toEqual(["raichu", "pichu"]);
    expect(filterNamedResources(dex, "")).toHaveLength(dex.length);
    expect(filterNamedResources(dex, "zzz-no-match")).toEqual([]);
  });
});

describe("mapLearnableMoves and loadPokemonMoves", () => {
  it("ranks level-up (highest level first), then machine, then other; dedupes and skips malformed entries", () => {
    const mapped = mapLearnableMoves({
      moves: [
        {
          move: { name: "acid-armor", url: "https://pokeapi.co/api/v2/move/151/" },
          version_group_details: [{ level_learned_at: 0, move_learn_method: { name: "level-up" } }],
        },
        {
          move: { name: "thunder", url: "https://pokeapi.co/api/v2/move/87/" },
          version_group_details: [{ level_learned_at: 0, move_learn_method: { name: "machine" } }],
        },
        {
          move: { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
          version_group_details: [
            { level_learned_at: 20, move_learn_method: { name: "level-up" } },
            { level_learned_at: 26, move_learn_method: { name: "level-up" } },
          ],
        },
        {
          move: { name: "egg-move", url: "https://pokeapi.co/api/v2/move/999/" },
          version_group_details: [{ level_learned_at: 0, move_learn_method: { name: "egg" } }],
        },
        {
          move: { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
          version_group_details: [{ level_learned_at: 5, move_learn_method: { name: "level-up" } }],
        },
        { move: null },
        { move: { name: "broken", url: "https://pokeapi.co/api/v2/move/" } },
      ],
    });

    expect(mapped.map((m) => m.label)).toEqual(["Thunderbolt", "Acid Armor", "Thunder", "Egg Move"]);
    expect(mapped[0].methodRank).toBe(0);
    expect(mapped[0].levelLearnedAt).toBe(26);
    expect(mapLearnableMoves({})).toEqual([]);
    expect(mapLearnableMoves(null)).toEqual([]);
  });

  it("loadPokemonMoves caches by species through SWR cache (dedupes repeated loads)", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        moves: [
          {
            move: { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
            version_group_details: [{ level_learned_at: 26, move_learn_method: { name: "level-up" } }],
          },
        ],
      }),
    );

    const first = await loadPokemonMoves(25);
    const second = await loadPokemonMoves(25);
    expect(first.map((m) => m.slug)).toEqual(["thunderbolt"]);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain("/pokemon/25/");

    clearPokeapiCache();
    await loadPokemonMoves(25);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
