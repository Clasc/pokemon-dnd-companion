import { render, screen, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SessionScreen from "@/features/session/SessionScreen";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makeAttack, makePokemon, makeTrainer } from "@/fixtures";
import { clearPokeapiCache } from "@/lib/pokeapi";

const originalFetch = global.fetch;

function installFetchMock() {
  global.fetch = jest.fn(async (input: unknown) => {
    const url = String(input);
    let body: unknown = { results: [] };
    if (url.includes("pokemon-species")) {
      body = {
        results: [
          { name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" },
          { name: "charizard", url: "https://pokeapi.co/api/v2/pokemon-species/6/" },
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

function arrangeParty(
  overrides: { p1?: Parameters<typeof makePokemon>[0]; p2?: Parameters<typeof makePokemon>[0] } = {},
) {
  useAppStore.setState({
    trainer: makeTrainer(),
    pokemonTeam: {
      p1: makePokemon({
        nickname: "Sparky",
        species: "Pikachu",
        type1: "electric",
        level: 5,
        maxHP: 40,
        currentHP: 40,
        xpIntoLevel: 50,
        attacks: [makeAttack({ name: "Thunderbolt", currentPp: 15, maxPp: 15 })],
        ...overrides.p1,
      }),
      p2: makePokemon({
        nickname: "Blaze",
        species: "Charmander",
        type1: "fire",
        maxHP: 30,
        currentHP: 30,
        attacks: [],
        ...overrides.p2,
      }),
    },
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

describe("SessionScreen — Pokémon card HP", () => {
  it("steps HP inline without opening a sheet and clamps at max", async () => {
    const user = userEvent.setup();
    arrangeParty();
    renderSession();

    expect(
      screen.getByRole("button", { name: "Heal 1 HP for Sparky" }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Deal 1 damage to Sparky" }));
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(39);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Adjust HP for Sparky, currently 39 of 40" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Heal 1 HP for Sparky" }));
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(40);
    expect(
      screen.getByRole("button", { name: "Heal 1 HP for Sparky" }),
    ).toBeDisabled();
  });

  it("moves the HP bar through mid, low, and fainted tiers", () => {
    arrangeParty({
      p1: { currentHP: 20 }, // exactly 50% → amber/mid tier
    });
    renderSession();

    let fill = screen.getByRole("progressbar", { name: "Sparky HP bar" })
      .firstElementChild;
    expect(fill).toHaveClass("bg-hp-mid-bar");

    act(() => {
      useAppStore.setState({
        pokemonTeam: {
          ...useAppStore.getState().pokemonTeam,
          p1: { ...useAppStore.getState().pokemonTeam.p1, currentHP: 9 }, // 22.5% → red
        },
      });
    });
    fill = screen.getByRole("progressbar", { name: "Sparky HP bar" }).firstElementChild;
    expect(fill).toHaveClass("bg-hp-low-bar");

    act(() => {
      useAppStore.setState({
        pokemonTeam: {
          ...useAppStore.getState().pokemonTeam,
          p1: { ...useAppStore.getState().pokemonTeam.p1, currentHP: 0 },
        },
      });
    });
    fill = screen.getByRole("progressbar", { name: "Sparky HP bar" }).firstElementChild;
    expect(fill).toHaveClass("bg-hp-fainted");
  });

  it("applies chunk damage and exact HP from the HP sheet, rejecting invalid input", async () => {
    const user = userEvent.setup();
    arrangeParty();
    renderSession();

    await user.click(
      screen.getByRole("button", { name: "Adjust HP for Sparky, currently 40 of 40" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Sparky · HP" });

    await user.click(within(dialog).getByRole("button", { name: "Take 5 damage" }));
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(35);
    expect(screen.getByRole("dialog", { name: "Sparky · HP" })).toBeInTheDocument();

    const exactInput = within(dialog).getByLabelText(/Set exact HP/);
    await user.clear(exactInput);
    await user.type(exactInput, "-5");
    await user.click(within(dialog).getByRole("button", { name: "Set HP" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Enter a number of 0 or more.",
    );
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(35);
    expect(window.alert).not.toHaveBeenCalled();

    await user.clear(exactInput);
    await user.type(exactInput, "20");
    await user.click(within(dialog).getByRole("button", { name: "Set HP" }));
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(20);
    expect(within(dialog).queryByRole("alert")).toBeNull();

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Adjust HP for Sparky, currently 20 of 40" }),
    ).toBeInTheDocument();
  });
});

describe("SessionScreen — XP & level up", () => {
  it("opens straight on the XP sheet, levels up, and jumps into stat editing", async () => {
    const user = userEvent.setup();
    arrangeParty();
    renderSession();

    await user.click(
      screen.getByRole("button", {
        name: "Adjust XP for Sparky, level 5, 50 of 91 XP",
      }),
    );

    // XP sheet opens directly — no HP sheet in between.
    expect(screen.getByRole("dialog", { name: "Sparky · XP" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Sparky · HP" })).toBeNull();

    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add 50 XP" }));
    expect(useAppStore.getState().pokemonTeam.p1).toMatchObject({
      level: 6,
      xpIntoLevel: 9,
    });

    expect(await screen.findByText("Sparky reached Lv 6!")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adjust stats" }));

    expect(screen.queryByRole("dialog", { name: "Sparky · XP" })).toBeNull();
    const details = screen.getByRole("dialog", { name: "Sparky" });
    expect(
      within(details).getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
    expect(
      within(details).getByRole("button", { name: "Close Sparky" }),
    ).toBeInTheDocument();
  });
});

describe("SessionScreen — status conditions", () => {
  it("applies and clears a primary condition plus Confused from the card badge", async () => {
    const user = userEvent.setup();
    arrangeParty();
    renderSession();

    const statusButton = () =>
      screen.getByRole("button", { name: /Status for Sparky/ });

    await user.click(statusButton());
    let dialog = screen.getByRole("dialog", { name: "Sparky · Status" });
    expect(within(dialog).queryByLabelText(/duration/i)).toBeNull();

    const burned = within(dialog).getByRole("button", { name: "Burned" });
    expect(burned).toHaveAttribute("aria-pressed", "false");
    await user.click(burned);
    expect(burned).toHaveAttribute("aria-pressed", "true");
    expect(useAppStore.getState().pokemonTeam.p1.status).toBe("burned");

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(
      screen.getByRole("button", { name: "Status for Sparky: Burned. Tap to change" }),
    ).toBeInTheDocument();

    // Confused stacks alongside the primary condition.
    await user.click(statusButton());
    dialog = screen.getByRole("dialog", { name: "Sparky · Status" });
    const confusedSwitch = within(dialog).getByRole("switch", { name: "Confused" });
    expect(confusedSwitch).toHaveAttribute("aria-checked", "false");
    await user.click(confusedSwitch);
    expect(confusedSwitch).toHaveAttribute("aria-checked", "true");
    expect(useAppStore.getState().pokemonTeam.p1.confused).toBe(true);
    expect(useAppStore.getState().pokemonTeam.p1.status).toBe("burned");

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(
      screen.getByRole("button", { name: "Status for Sparky: Burned, Confused. Tap to change" }),
    ).toBeInTheDocument();

    // Clear all conditions resets both.
    await user.click(statusButton());
    dialog = screen.getByRole("dialog", { name: "Sparky · Status" });
    await user.click(within(dialog).getByRole("button", { name: "Clear all conditions" }));
    expect(useAppStore.getState().pokemonTeam.p1.status).toBeUndefined();
    // normalizePokemon omits false-y condition flags, so cleared confusion is absent (falsy).
    expect(useAppStore.getState().pokemonTeam.p1.confused).toBeFalsy();

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(
      screen.getByRole("button", { name: "Status for Sparky: No conditions. Tap to change" }),
    ).toBeInTheDocument();
  });

  it("disables attacks while fainted and offers revive instead of status toggles", async () => {
    const user = userEvent.setup();
    arrangeParty({
      p1: { currentHP: 0, status: undefined },
    });
    renderSession();

    expect(screen.getByText("Fainted")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Thunderbolt, disabled while Sparky is fainted" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deal 1 damage to Sparky" })).toBeDisabled();

    // Status sheet on a fainted Pokémon shows revive controls, not fake toggles.
    await user.click(
      screen.getByRole("button", { name: "Status for Sparky: Fainted. Tap to change" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Sparky · Status" });
    expect(
      within(dialog).getByRole("button", { name: "Revive (50% HP)" }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Burned" })).toBeNull();
    expect(within(dialog).queryByRole("switch", { name: "Confused" })).toBeNull();

    await user.click(within(dialog).getByRole("button", { name: "Revive (50% HP)" }));
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(20); // 50% of 40

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(
      screen.getByRole("button", { name: "Use Thunderbolt, 15 of 15 PP remaining" }),
    ).toBeEnabled();
    expect(screen.queryByText("Fainted")).toBeNull();
  });
});
