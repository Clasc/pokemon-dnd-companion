import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SessionScreen from "@/features/session/SessionScreen";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makeTrainer } from "@/fixtures";
import { clearPokeapiCache } from "@/lib/pokeapi";

const originalFetch = global.fetch;

const SPECIES_LIST = {
  results: [
    { name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" },
    { name: "charizard", url: "https://pokeapi.co/api/v2/pokemon-species/6/" },
    { name: "mr-mime", url: "https://pokeapi.co/api/v2/pokemon-species/122/" },
  ],
};

const MOVE_LIST = {
  results: [
    { name: "thunderbolt", url: "https://pokeapi.co/api/v2/move/85/" },
    { name: "quick-attack", url: "https://pokeapi.co/api/v2/move/98/" },
  ],
};

const ITEM_LIST = {
  results: [
    { name: "potion", url: "https://pokeapi.co/api/v2/item/17/" },
    { name: "super-potion", url: "https://pokeapi.co/api/v2/item/18/" },
  ],
};

function installFetchMock() {
  global.fetch = jest.fn(async (input: unknown) => {
    const url = String(input);
    let body: unknown = { results: [] };
    if (url.includes("pokemon-species")) {
      body = SPECIES_LIST;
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
      body = MOVE_LIST;
    } else if (url.includes("/move/")) {
      body = { id: 85, name: "thunderbolt", pp: 15 };
    } else if (url.includes("/item")) {
      body = ITEM_LIST;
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

beforeEach(async () => {
  clearPokeapiCache();
  installFetchMock();
  await useAppStore.persist.rehydrate();
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe("SessionScreen — onboarding", () => {
  it("renders onboarding for a fresh save with no splash screen or loading skeleton", () => {
    renderSession();

    expect(
      screen.getByRole("heading", { level: 1, name: /field journal/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/splash/i)).toBeNull();
    expect(screen.queryByLabelText("Loading your session")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows an inline error instead of window.alert when the trainer name is blank", async () => {
    const user = userEvent.setup();
    renderSession();

    await user.click(screen.getByRole("button", { name: "Start tracking" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Enter your trainer's name.");
    expect(window.alert).not.toHaveBeenCalled();
    expect(useAppStore.getState().trainer).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: /field journal/i }),
    ).toBeInTheDocument();
  });

  it("creates a level-1 trainer at the chosen max HP and renders the trainer strip", async () => {
    const user = userEvent.setup();
    renderSession();

    await user.type(screen.getByLabelText(/Trainer name/), "Red");
    const maxHpInput = screen.getByLabelText(/Max HP/);
    await user.clear(maxHpInput);
    await user.type(maxHpInput, "40");
    await user.click(screen.getByRole("button", { name: "Start tracking" }));

    expect(useAppStore.getState().trainer).toMatchObject({
      name: "Red",
      level: 1,
      maxHP: 40,
      currentHP: 40,
    });
    expect(window.alert).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Edit trainer profile for Red" }),
    ).toBeInTheDocument();
  });

  it("loads the sample trainer and four Pokémon from the sample-party button", async () => {
    const user = userEvent.setup();
    renderSession();

    await user.click(
      screen.getByRole("button", { name: "Explore with a sample party" }),
    );

    const state = useAppStore.getState();
    expect(state.trainer).toMatchObject({ name: "Ash" });
    expect(Object.keys(state.pokemonTeam)).toHaveLength(4);

    expect(
      screen.getByRole("button", { name: "Open Sparky details" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Blaze details" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Ivy details" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Squirtle details" }),
    ).toBeInTheDocument();
    // Squirtle ships fainted in the sample save.
    expect(screen.getByText("Fainted")).toBeInTheDocument();
  });
});

describe("SessionScreen — trainer HP", () => {
  it("applies damage live inside the sheet and heals back to full", async () => {
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer() });
    renderSession();

    await user.click(
      screen.getByRole("button", { name: "Trainer HP 50 of 50 — open HP controls" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Red · HP" });

    await user.click(within(dialog).getByRole("button", { name: "Take 5 damage" }));
    expect(useAppStore.getState().trainer?.currentHP).toBe(45);
    // Sheet stays open while the strip updates behind it.
    expect(
      screen.getByRole("dialog", { name: "Red · HP" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Trainer HP 45 of 50 — open HP controls" }),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Trainer HP 45 of 50 — open HP controls" }),
    );
    await user.click(screen.getByRole("button", { name: "Full heal" }));
    expect(useAppStore.getState().trainer?.currentHP).toBe(50);
  });
});

describe("SessionScreen — money", () => {
  it("spends an amount, closes the sheet, and restores the exact balance via Undo", async () => {
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer({ pokedollars: 2500 }) });
    renderSession();

    await user.click(
      screen.getByRole("button", { name: /open money controls/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "Pokédollars" });

    await user.type(within(dialog).getByLabelText(/Amount/), "500");
    await user.click(within(dialog).getByRole("button", { name: "Spend" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer?.pokedollars).toBe(2000);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Spent 500 Pokédollars",
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(useAppStore.getState().trainer?.pokedollars).toBe(2500);
  });

  it("clamps spending at zero and adds money on top of the balance", async () => {
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer({ pokedollars: 2500 }) });
    renderSession();

    // Overspend never drives the balance negative.
    await user.click(
      screen.getByRole("button", { name: /open money controls/ }),
    );
    await user.type(within(screen.getByRole("dialog")).getByLabelText(/Amount/), "999999");
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Spend" }),
    );
    expect(useAppStore.getState().trainer?.pokedollars).toBe(0);

    await user.click(
      screen.getByRole("button", { name: /open money controls/ }),
    );
    await user.type(within(screen.getByRole("dialog")).getByLabelText(/Amount/), "150");
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Add money" }),
    );
    expect(useAppStore.getState().trainer?.pokedollars).toBe(150);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("SessionScreen — bag", () => {
  it("adds items with case-insensitive stacking, adjusts quantities, and undoes removal", async () => {
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer({ inventory: [] }) });
    renderSession();

    await user.click(screen.getByRole("button", { name: /open bag/i }));
    let dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });

    // Add "Potion"
    await user.click(within(dialog).getByRole("button", { name: "Add item" }));
    dialog = screen.getByRole("dialog", { name: "Add to Bag" });
    await user.type(within(dialog).getByLabelText(/Item name/), "Potion");
    await user.click(within(dialog).getByRole("button", { name: "Add to Bag" }));

    expect(useAppStore.getState().trainer?.inventory).toMatchObject([
      { name: "Potion", quantity: 1 },
    ]);
    dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });
    expect(within(dialog).getByText("Potion")).toBeInTheDocument();

    // Adding "potion" again stacks onto the same row, keeping the first casing.
    await user.click(within(dialog).getByRole("button", { name: "Add item" }));
    dialog = screen.getByRole("dialog", { name: "Add to Bag" });
    await user.type(within(dialog).getByLabelText(/Item name/), "potion");
    await user.click(within(dialog).getByRole("button", { name: "Add to Bag" }));

    expect(useAppStore.getState().trainer?.inventory).toMatchObject([
      { name: "Potion", quantity: 2 },
    ]);
    dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });
    expect(within(dialog).getAllByText("Potion")).toHaveLength(1);

    await user.click(
      within(dialog).getByRole("button", { name: "Increase Potion quantity" }),
    );
    expect(useAppStore.getState().trainer?.inventory[0].quantity).toBe(3);

    await user.click(
      within(dialog).getByRole("button", { name: "Decrease Potion quantity" }),
    );
    expect(useAppStore.getState().trainer?.inventory[0].quantity).toBe(2);

    // Remove + Undo restores the row with its previous quantity.
    await user.click(
      within(dialog).getByRole("button", { name: "Remove all Potion" }),
    );
    expect(screen.queryByRole("button", { name: "Remove all Potion" })).toBeNull();
    expect(useAppStore.getState().trainer?.inventory).toHaveLength(0);

    expect(await screen.findByRole("status")).toHaveTextContent("Removed Potion (×2)");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(useAppStore.getState().trainer?.inventory).toMatchObject([
      { name: "Potion", quantity: 2 },
    ]);
    dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });
    expect(within(dialog).getByText("Potion")).toBeInTheDocument();
  });

  it("reopens on the list view even after closing from the Add view", async () => {
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer({ inventory: [] }) });
    renderSession();

    await user.click(screen.getByRole("button", { name: /open bag/i }));
    let dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });
    await user.click(within(dialog).getByRole("button", { name: "Add item" }));

    dialog = screen.getByRole("dialog", { name: "Add to Bag" });
    await user.click(within(dialog).getByRole("button", { name: "Close Add to Bag" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: /open bag/i }));
    dialog = screen.getByRole("dialog", { name: "Trainer's Bag" });
    expect(within(dialog).getByRole("button", { name: "Add item" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Add to Bag" })).toBeNull();
    expect(within(dialog).getByText("Your bag is empty")).toBeInTheDocument();
  });
});
