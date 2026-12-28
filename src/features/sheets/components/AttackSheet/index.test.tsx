import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AttackSheet } from "./index";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makePokemon, makeTrainer } from "@/fixtures";
import { clearPokeapiCache, getPixelSpriteUrl } from "@/lib/pokeapi";

const PIKACHU_MOVES_PAYLOAD = {
  id: 25,
  name: "pikachu",
  moves: [
    {
      move: { name: "quick-attack", url: "https://pokeapi.co/api/v2/move/98/" },
      version_group_details: [{ level_learned_at: 5, move_learn_method: { name: "level-up" } }],
    },
    {
      move: { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
      version_group_details: [{ level_learned_at: 26, move_learn_method: { name: "level-up" } }],
    },
    {
      move: { name: "volt-tackle", url: "https://pokeapi.co/api/v2/move/344/" },
      version_group_details: [{ level_learned_at: 50, move_learn_method: { name: "level-up" } }],
    },
  ],
};

const GLOBAL_MOVES_LIST = {
  results: [
    { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
    { name: "acid", url: "https://pokeapi.co/api/v2/move/44/" },
    { name: "absorb", url: "https://pokeapi.co/api/v2/move/71/" },
    { name: "volt-tackle", url: "https://pokeapi.co/api/v2/move/344/" },
  ],
};

function jsonResponse(body: unknown) {
  return { ok: true, status: 200, json: async () => body } as Response;
}

function seedPikachu() {
  useAppStore.setState({
    trainer: makeTrainer(),
    pokemonTeam: {
      p1: makePokemon({
        species: "Pikachu",
        nickname: "Sparky",
        spriteUrl: getPixelSpriteUrl(25),
        attacks: [],
      }),
    },
  });
}

function renderAddSheet(onClose = jest.fn()) {
  render(
    <ToastProvider>
      <AttackSheet open onClose={onClose} pokemonId="p1" mode="add" />
    </ToastProvider>,
  );
  return onClose;
}

const originalFetch = global.fetch;

beforeEach(() => {
  clearPokeapiCache();
  seedPikachu();
});

afterEach(() => {
  global.fetch = originalFetch;
  clearPokeapiCache();
});

describe("AttackSheet — learnable attack suggestions", () => {
  it("leads initial suggestions with learnable moves, keeps others searchable, and saves with auto PP", async () => {
    global.fetch = jest.fn(async (input: unknown) => {
      const url = String(input);
      if (url.includes("/move?limit=")) return jsonResponse(GLOBAL_MOVES_LIST);
      if (url.includes("/pokemon/25/")) return jsonResponse(PIKACHU_MOVES_PAYLOAD);
      if (url.includes("/move/85/")) return jsonResponse({ id: 85, name: "thunderbolt", pp: 15 });
      return jsonResponse({ id: 1, name: "acid", pp: 30 });
    }) as unknown as typeof global.fetch;

    const user = userEvent.setup();
    const onClose = renderAddSheet();
    const dialog = screen.getByRole("dialog", { name: "New attack for Sparky" });

    const combo = within(dialog).getByRole("combobox");
    await user.click(combo);

    await screen.findByRole("option", { name: "Volt Tackle" });
    const initialLabels = screen.getAllByRole("option").map((el) => el.textContent);
    expect(initialLabels.slice(0, 3)).toEqual(["Volt Tackle", "Thunderbolt", "Quick Attack"]);
    expect(initialLabels.indexOf("Acid")).toBeGreaterThan(initialLabels.indexOf("Quick Attack"));
    expect(within(dialog).getByTitle("Learnable first")).toBeVisible();

    // Non-learnable global moves are still searchable by typing
    await user.clear(combo);
    await user.type(combo, "Acid");
    expect(await screen.findByRole("option", { name: "Acid" })).toBeInTheDocument();

    // Pick a learnable move -> PP auto-fills from move details -> Save works
    await user.clear(combo);
    await user.type(combo, "thunderbolt");
    await user.click(await screen.findByRole("option", { name: "Thunderbolt" }));
    await waitFor(() => expect(within(dialog).getByLabelText(/Max PP/)).toHaveValue(15));

    await user.click(within(dialog).getByRole("button", { name: "Add attack" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().pokemonTeam.p1.attacks).toHaveLength(1);
    expect(useAppStore.getState().pokemonTeam.p1.attacks[0]).toMatchObject({
      name: "Thunderbolt",
      maxPp: 15,
      currentPp: 15,
    });
    expect(window.alert).not.toHaveBeenCalled();
  });

  it("falls back to global suggestions and saves custom moves when species lookup 404s", async () => {
    global.fetch = jest.fn(async (input: unknown) => {
      const url = String(input);
      if (url.includes("/move?limit=")) return jsonResponse(GLOBAL_MOVES_LIST);
      if (url.includes("/pokemon/")) return { ok: false, status: 404, json: async () => ({}) } as Response;
      return jsonResponse({});
    }) as unknown as typeof global.fetch;

    const user = userEvent.setup();
    const onClose = renderAddSheet();
    const dialog = screen.getByRole("dialog");

    const combo = within(dialog).getByRole("combobox");
    await user.click(combo);
    expect(await screen.findByRole("option", { name: "Absorb" })).toBeInTheDocument();
    expect(within(dialog).queryByTitle("Learnable first")).toBeNull();

    await user.clear(combo);
    await user.type(combo, "Custom Volt Strike");
    await user.click(within(dialog).getByRole("button", { name: "Add attack" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().pokemonTeam.p1.attacks[0].name).toBe("Custom Volt Strike");
  });

  it("never overwrites typed draft values when learnable suggestions resolve late", async () => {
    let resolveSpecies!: (res: Response) => void;
    global.fetch = jest.fn((input: unknown) => {
      const url = String(input);
      if (url.includes("/move?limit=")) return Promise.resolve(jsonResponse(GLOBAL_MOVES_LIST));
      if (url.includes("/pokemon/25/")) {
        return new Promise<Response>((resolve) => { resolveSpecies = resolve; });
      }
      return Promise.resolve(jsonResponse({}));
    }) as unknown as typeof global.fetch;

    const user = userEvent.setup();
    renderAddSheet();
    const dialog = screen.getByRole("dialog");

    const combo = within(dialog).getByRole("combobox");
    const maxPp = within(dialog).getByLabelText(/Max PP/);
    await user.clear(combo);
    await user.type(combo, "My Draft Move");
    await user.clear(maxPp);
    await user.type(maxPp, "22");

    resolveSpecies(jsonResponse(PIKACHU_MOVES_PAYLOAD));
    await waitFor(() => expect(within(dialog).getByTitle("Learnable first")).toBeVisible());

    expect(combo).toHaveValue("My Draft Move");
    expect(maxPp).toHaveValue(22);
  });
});
