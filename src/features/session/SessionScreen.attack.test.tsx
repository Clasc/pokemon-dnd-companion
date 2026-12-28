import { render, screen, within, act, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SessionScreen from "@/features/session/SessionScreen";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makeAttack, makePokemon, makeTrainer } from "@/fixtures";
import { clearPokeapiCache } from "@/lib/pokeapi";

const originalFetch = global.fetch;
const SPECIES_DETAIL_URL = "https://pokeapi.co/api/v2/pokemon/25/";

function installFetchMock() {
  global.fetch = jest.fn(async (input: unknown) => {
    const url = String(input);
    let body: unknown = { results: [] };
    if (url.includes("pokemon-species")) {
      body = {
        results: [
          { name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" },
          { name: "charizard", url: "https://pokeapi.co/api/v2/pokemon-species/6/" },
          { name: "mr-mime", url: "https://pokeapi.co/api/v2/pokemon-species/122/" },
        ],
      };
    } else if (url.includes("/pokemon/25/")) {
      body = {
        id: 25,
        name: "pikachu",
        types: [{ slot: 1, type: { name: "electric" } }],
        sprites: {
          front_default:
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png",
        },
      };
    } else if (url.includes("/move") && url.includes("?limit=")) {
      body = {
        results: [
          { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
          { name: "quick-attack", url: "https://pokeapi.co/api/v2/move/98/" },
        ],
      };
    } else if (url.includes("/move/")) {
      body = { id: 85, name: "thunderbolt", pp: 15 };
    }
    return { ok: true, json: async () => body } as Response;
  }) as unknown as typeof global.fetch;
}

function renderSession() {
  return render(
    <ToastProvider>
      <SessionScreen />
    </ToastProvider>,
  );
}

function arrangeParty(pokemonTeam: Record<string, ReturnType<typeof makePokemon>>) {
  useAppStore.setState({ trainer: makeTrainer(), pokemonTeam });
}

async function flushAsync() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(async () => {
  clearPokeapiCache();
  installFetchMock();
  await useAppStore.persist.rehydrate();
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe("SessionScreen — attack PP", () => {
  it("spends PP per tap, floors at zero, and restores from the out-of-PP sheet", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [makeAttack({ name: "Thunderbolt", currentPp: 15, maxPp: 15 })],
      }),
    });
    renderSession();

    for (let pp = 15; pp >= 1; pp -= 1) {
      await user.click(
        screen.getByRole("button", { name: `Use Thunderbolt, ${pp} of 15 PP remaining` }),
      );
    }

    expect(useAppStore.getState().pokemonTeam.p1.attacks[0].currentPp).toBe(0);
    expect(screen.queryByRole("button", { name: /Use Thunderbolt/ })).toBeNull();

    // The 0-PP button opens the restore sheet instead of decrementing further.
    await user.click(
      screen.getByRole("button", { name: "Thunderbolt is out of PP — restore PP" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Edit Thunderbolt" });
    expect(within(dialog).getByText("Out of PP")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Restore PP to max" }),
    );
    expect(useAppStore.getState().pokemonTeam.p1.attacks[0].currentPp).toBe(15);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Use Thunderbolt, 15 of 15 PP remaining" }),
    ).toBeInTheDocument();
  });

  it("restores spent PP for the whole party and undoes back to the spent values", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [makeAttack({ name: "Thunderbolt", currentPp: 5, maxPp: 15 })],
      }),
      p2: makePokemon({
        nickname: "Blaze",
        attacks: [makeAttack({ name: "Scratch", currentPp: 3, maxPp: 20 })],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Restore PP" }));
    const team = useAppStore.getState().pokemonTeam;
    expect(team.p1.attacks[0]).toMatchObject({ currentPp: 15, maxPp: 15 });
    expect(team.p2.attacks[0]).toMatchObject({ currentPp: 20, maxPp: 20 });

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Restored PP for your whole party",
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));

    const restored = useAppStore.getState().pokemonTeam;
    expect(restored.p1.attacks[0].currentPp).toBe(5);
    expect(restored.p2.attacks[0].currentPp).toBe(3);
  });
});

describe("SessionScreen — attack editing", () => {
  it("edits attack fields without ever refilling current PP", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [
          makeAttack({ name: "Thunderbolt", currentPp: 7, maxPp: 15, moveBonus: 5, damageDice: "d10" }),
        ],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Edit Thunderbolt" }));
    const dialog = screen.getByRole("dialog", { name: "Edit Thunderbolt" });

    expect(within(dialog).getByLabelText(/Attack name/)).toHaveValue("Thunderbolt");
    expect(within(dialog).getByLabelText(/Max PP/)).toHaveValue(15);
    expect(within(dialog).getByLabelText(/Current PP/)).toHaveValue(7);
    expect(within(dialog).getByLabelText(/Move Bonus/)).toHaveValue(5);
    expect(within(dialog).getByRole("button", { name: "Damage d10" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const bonus = within(dialog).getByLabelText(/Move Bonus/);
    await user.clear(bonus);
    await user.type(bonus, "8");
    await user.click(within(dialog).getByRole("button", { name: "Damage d6" }));
    await user.click(within(dialog).getByRole("button", { name: "Save attack" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    // Regression guard: editing must not refill spent PP.
    expect(useAppStore.getState().pokemonTeam.p1.attacks[0]).toMatchObject({
      name: "Thunderbolt",
      moveBonus: 8,
      damageDice: "d6",
      currentPp: 7,
      maxPp: 15,
    });
  });

  it("removes an attack with confirmation and restores it at its original index on Undo", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [
          makeAttack({ name: "Thunderbolt" }),
          makeAttack({ name: "Quick Attack", currentPp: 20, maxPp: 20 }),
        ],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Edit Thunderbolt" }));
    let dialog = screen.getByRole("dialog", { name: "Edit Thunderbolt" });

    await user.click(within(dialog).getByRole("button", { name: "Remove attack" }));
    // Inline confirm replaces the initial button, so only one "Remove attack" remains.
    dialog = screen.getByRole("dialog", { name: "Edit Thunderbolt" });
    await user.click(within(dialog).getByRole("button", { name: "Remove attack" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().pokemonTeam.p1.attacks).toHaveLength(1);
    expect(useAppStore.getState().pokemonTeam.p1.attacks[0].name).toBe("Quick Attack");

    expect(await screen.findByText("Removed Thunderbolt")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));

    const attacks = useAppStore.getState().pokemonTeam.p1.attacks;
    expect(attacks).toHaveLength(2);
    expect(attacks.map((a) => a.name)).toEqual(["Thunderbolt", "Quick Attack"]);
  });

  it("rejects an unnamed attack, then appends a custom attack with full PP", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [makeAttack({ name: "Thunderbolt" })],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Add attack to Sparky" }));
    const dialog = screen.getByRole("dialog", { name: "New attack for Sparky" });

    await user.click(within(dialog).getByRole("button", { name: "Add attack" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Attack needs a name.");
    expect(useAppStore.getState().pokemonTeam.p1.attacks).toHaveLength(1);

    await user.type(within(dialog).getByLabelText(/Attack name/), "Vine Whip");
    const maxPp = within(dialog).getByLabelText(/Max PP/);
    await user.clear(maxPp);
    await user.type(maxPp, "20");
    await user.click(within(dialog).getByRole("button", { name: "Add attack" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().pokemonTeam.p1.attacks).toHaveLength(2);
    expect(useAppStore.getState().pokemonTeam.p1.attacks[1]).toMatchObject({
      name: "Vine Whip",
      maxPp: 20,
      currentPp: 20,
    });
    expect(
      screen.getByRole("button", { name: "Use Vine Whip, 20 of 20 PP remaining" }),
    ).toBeInTheDocument();
  });

  it("hides the add-attack slot once a Pokémon has four attacks", () => {
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [
          makeAttack({ name: "Thunderbolt" }),
          makeAttack({ name: "Quick Attack" }),
          makeAttack({ name: "Iron Tail" }),
          makeAttack({ name: "Growl", damageDice: undefined }),
        ],
      }),
    });
    renderSession();

    expect(
      screen.queryByRole("button", { name: "Add attack to Sparky" }),
    ).toBeNull();
  });
});

describe("SessionScreen — Pokémon add form", () => {
  it("adds a Pokémon at full HP for the chosen max HP", async () => {
    const user = userEvent.setup();
    arrangeParty({});
    renderSession();

    await user.click(screen.getByRole("button", { name: "Add Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Add to your party" });

    expect(within(dialog).getByLabelText(/Species/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Max HP/)).toBeInTheDocument();
    // New Pokémon join at full HP — there is no current-HP field on Add.
    expect(within(dialog).queryByLabelText(/Current HP/)).toBeNull();

    await user.click(within(dialog).getByLabelText(/Species/));
    await user.click(await screen.findByRole("option", { name: "Pikachu" }));
    await waitFor(() =>
      expect(within(dialog).getByLabelText(/Type 1/)).toHaveValue("electric"),
    );

    const maxHp = within(dialog).getByLabelText(/Max HP/);
    await user.clear(maxHp);
    await user.type(maxHp, "55");
    await user.click(within(dialog).getByRole("button", { name: "Add Pokémon" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    const team = useAppStore.getState().pokemonTeam;
    const ids = Object.keys(team);
    expect(ids).toHaveLength(1);
    expect(team[ids[0]]).toMatchObject({
      species: "Pikachu",
      maxHP: 55,
      currentHP: 55,
      level: 1,
    });
  });

  it("disables the header add button when the party is full", () => {
    const team: Record<string, ReturnType<typeof makePokemon>> = {};
    for (let i = 1; i <= 6; i += 1) {
      team[`p${i}`] = makePokemon({ nickname: `Mon${i}` });
    }
    arrangeParty(team);
    renderSession();

    expect(screen.getByRole("button", { name: "Full (6/6)" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Add Pokémon" })).toBeNull();
  });

  it("CON-001: species auto-fill never clobbers homebrew max HP or ability scores", async () => {
    const user = userEvent.setup();
    arrangeParty({});
    renderSession();

    await user.click(screen.getByRole("button", { name: "Add Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Add to your party" });

    const advanced = within(dialog).getByRole("button", {
      name: /Abilities & Armor Class/,
    });
    expect(advanced).toHaveAttribute("aria-expanded", "false");
    await user.click(advanced);
    expect(
      within(dialog).getByRole("button", { name: /Abilities & Armor Class/ }),
    ).toHaveAttribute("aria-expanded", "true");

    const maxHp = within(dialog).getByLabelText(/Max HP/);
    await user.clear(maxHp);
    await user.type(maxHp, "44");
    const strength = within(dialog).getByLabelText(/Strength/);
    await user.clear(strength);
    await user.type(strength, "15");

    await user.click(within(dialog).getByLabelText(/Species/));
    await user.click(await screen.findByRole("option", { name: "Pikachu" }));

    // Wait until the background species details resolved (types auto-fill is the proof).
    await waitFor(() =>
      expect(within(dialog).getByLabelText(/Type 1/)).toHaveValue("electric"),
    );

    expect(within(dialog).getByLabelText(/Max HP/)).toHaveValue(44);
    expect(within(dialog).getByLabelText(/Strength/)).toHaveValue(15);
    expect(within(dialog).getByLabelText(/Level/)).toHaveValue(1);
  });

  it("keeps a manually chosen type when species details arrive (typesDirty guard)", async () => {
    const user = userEvent.setup();
    arrangeParty({});
    renderSession();

    await user.click(screen.getByRole("button", { name: "Add Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Add to your party" });

    await user.selectOptions(within(dialog).getByLabelText(/Type 1/), "fire");
    expect(within(dialog).getByLabelText(/Type 1/)).toHaveValue("fire");

    await user.click(within(dialog).getByLabelText(/Species/));
    await user.click(await screen.findByRole("option", { name: "Pikachu" }));
    expect(global.fetch).toHaveBeenCalledWith(SPECIES_DETAIL_URL);

    // Let the details promise settle — the manual type must survive it.
    await flushAsync();
    expect(within(dialog).getByLabelText(/Type 1/)).toHaveValue("fire");
    expect(within(dialog).getByLabelText(/Species/)).toHaveValue("Pikachu");
  });
});

describe("SessionScreen — Pokémon edit form", () => {
  it("auto-syncs AC from Dexterity until manually overridden, then honors the Auto chip", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        armorClass: 11,
        attributes: {
          strength: 10,
          dexterity: 12,
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10,
        },
        attacks: [makeAttack({ name: "Thunderbolt" })],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Open Sparky details" }));
    const dialog = screen.getByRole("dialog", { name: "Sparky" });

    const ac = within(dialog).getByLabelText(/Armor Class/);
    const dex = within(dialog).getByLabelText(/Dexterity/);
    expect(ac).toHaveValue(11);
    expect(dex).toHaveValue(12);

    // DEX 12 → 10 + 1 = 13 AC while AC is still on auto.
    await user.clear(dex);
    await user.type(dex, "16");
    expect(ac).toHaveValue(13);

    // Manual override pins AC…
    await user.clear(ac);
    await user.type(ac, "17");
    await user.clear(dex);
    await user.type(dex, "18");
    expect(ac).toHaveValue(17);

    // …until the Auto chip re-syncs it to 10 + 4 = 14.
    await user.click(within(dialog).getByRole("button", { name: "Auto: 10 + DEX (14)" }));
    expect(ac).toHaveValue(14);
  });

  it("blocks saving with an invalid Max HP, then saves a nickname change", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({ nickname: "Sparky", maxHP: 40, attacks: [] }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Open Sparky details" }));
    const dialog = screen.getByRole("dialog", { name: "Sparky" });

    const maxHp = within(dialog).getByLabelText(/Max HP/);
    await user.clear(maxHp);
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Max HP must be at least 1.",
    );
    expect(screen.getByRole("dialog", { name: "Sparky" })).toBeInTheDocument();
    expect(useAppStore.getState().pokemonTeam.p1.maxHP).toBe(40);

    await user.type(maxHp, "40");
    const nickname = within(dialog).getByLabelText(/Nickname/);
    await user.clear(nickname);
    await user.type(nickname, "Zappy");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().pokemonTeam.p1).toMatchObject({
      nickname: "Zappy",
      maxHP: 40,
    });
    expect(
      screen.getByRole("button", { name: "Open Zappy details" }),
    ).toBeInTheDocument();
  });

  it("removes the middle party member and restores it in position on Undo", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({ nickname: "Sparky", attacks: [] }),
      p2: makePokemon({ nickname: "Blaze", attacks: [] }),
      p3: makePokemon({ nickname: "Rocky", species: "Geodude", attacks: [] }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Open Blaze details" }));
    let dialog = screen.getByRole("dialog", { name: "Blaze" });

    await user.click(within(dialog).getByRole("button", { name: "Remove from party" }));
    dialog = screen.getByRole("dialog", { name: "Blaze" });
    await user.click(within(dialog).getByRole("button", { name: "Remove from party" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual(["p1", "p3"]);
    expect(screen.queryByRole("button", { name: "Open Blaze details" })).toBeNull();

    expect(await screen.findByText("Removed Blaze from party")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));

    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual(["p1", "p2", "p3"]);
    const cardOrder = screen
      .getAllByRole("article")
      .map((card) => card.getAttribute("aria-label"));
    expect(cardOrder).toEqual(["Sparky", "Blaze", "Rocky"]);
  });

  it("reorders moves and keeps nested attack editing stacked correctly", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: makePokemon({
        nickname: "Sparky",
        attacks: [
          makeAttack({ name: "Tackle", moveBonus: 0, damageDice: undefined }),
          makeAttack({ name: "Growl", moveBonus: 0, damageDice: undefined }),
        ],
      }),
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Open Sparky details" }));
    const dialog = screen.getByRole("dialog", { name: "Sparky" });

    await user.click(within(dialog).getByRole("button", { name: "Move Growl earlier" }));
    expect(useAppStore.getState().pokemonTeam.p1.attacks.map((a) => a.name)).toEqual([
      "Growl",
      "Tackle",
    ]);

    await user.click(within(dialog).getByRole("button", { name: "Move Growl later" }));
    expect(useAppStore.getState().pokemonTeam.p1.attacks.map((a) => a.name)).toEqual([
      "Tackle",
      "Growl",
    ]);

    // Nested attack sheet: Escape closes only the inner sheet.
    await user.click(within(dialog).getByRole("button", { name: "Add attack" }));
    expect(screen.getByRole("dialog", { name: "New attack for Sparky" })).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(2);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "New attack for Sparky" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Sparky" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Sparky" })).getByRole("button", {
        name: "Save changes",
      }),
    ).toBeInTheDocument();
  });
});
