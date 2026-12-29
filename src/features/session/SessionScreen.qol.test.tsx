import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SessionScreen from "@/features/session/SessionScreen";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makeAttack, makePokemon, makeTrainer } from "@/fixtures";

function renderSession() {
  return render(
    <ToastProvider>
      <SessionScreen />
    </ToastProvider>,
  );
}

beforeEach(async () => {
  await useAppStore.persist.rehydrate();
});

describe("SessionScreen — Active Pokémon marker", () => {
  it("toggles active Pokémon across cards and updates the TrainerStrip pip, blocking fainted Pokémon", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 500 }),
      pokemonTeam: {
        p1: makePokemon({ nickname: "Sparky", species: "Pikachu", currentHP: 30, maxHP: 40 }),
        p2: makePokemon({ nickname: "Blaze", species: "Charizard", currentHP: 50, maxHP: 80 }),
        p3: makePokemon({ nickname: "Shell", species: "Squirtle", currentHP: 0, maxHP: 30 }),
      },
      activePokemonId: undefined,
    });
    renderSession();

    const faintedSendBtn = screen.getByRole("button", {
      name: "Shell is fainted and cannot be sent out",
    });
    expect(faintedSendBtn).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Send out Sparky as active Pokémon" }));
    expect(useAppStore.getState().activePokemonId).toBe("p1");
    expect(
      screen.getByRole("button", { name: "Sparky is active in battle. Tap to bench" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /Sparky — HP 30 of 40, active\. Jump to card/ }),
    ).toBeInTheDocument();

    // Switching directly to Blaze moves the active marker
    await user.click(screen.getByRole("button", { name: "Send out Blaze as active Pokémon" }));
    expect(useAppStore.getState().activePokemonId).toBe("p2");
    expect(
      screen.getByRole("button", { name: "Blaze is active in battle. Tap to bench" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Send out Sparky as active Pokémon" }),
    ).toHaveAttribute("aria-pressed", "false");

    // Tapping Active benches Blaze
    await user.click(
      screen.getByRole("button", { name: "Blaze is active in battle. Tap to bench" }),
    );
    expect(useAppStore.getState().activePokemonId).toBeUndefined();
  });
});

describe("SessionScreen — Rest & Poké Center sheet", () => {
  it("visits Poké Center for selected Pokémon at 50 PD each, blocks overspend, and undoes", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 75, currentHP: 20, maxHP: 50 }),
      pokemonTeam: {
        p1: makePokemon({
          nickname: "Sparky",
          species: "Pikachu",
          currentHP: 10,
          maxHP: 40,
          status: "paralyzed",
          attacks: [makeAttack({ name: "Thunderbolt", currentPp: 3, maxPp: 15 })],
        }),
        p2: makePokemon({
          nickname: "Blaze",
          species: "Charizard",
          currentHP: 25,
          maxHP: 60,
          attacks: [makeAttack({ name: "Flamethrower", currentPp: 2, maxPp: 15 })],
        }),
      },
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Rest or visit Poké Center" }));
    const dialog = screen.getByRole("dialog", { name: "Rest & Recovery" });

    // Both Pokémon need care and are pre-selected (2 x 50 = 100 PD > 75 PD balance)
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Not enough Pokédollars");
    expect(
      within(dialog).getByRole("button", { name: "Heal at Poké Center (100 PD)" }),
    ).toBeDisabled();

    // Uncheck Blaze so cost drops to 50 PD
    await user.click(within(dialog).getByRole("button", { name: /Blaze/ }));
    expect(within(dialog).queryByRole("alert")).toBeNull();
    const confirmBtn = within(dialog).getByRole("button", {
      name: "Heal at Poké Center (50 PD)",
    });
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);

    expect(screen.queryByRole("dialog")).toBeNull();
    const state = useAppStore.getState();
    expect(state.trainer?.pokedollars).toBe(25);
    expect(state.pokemonTeam.p1.currentHP).toBe(40);
    expect(state.pokemonTeam.p1.status).toBeUndefined();
    expect(state.pokemonTeam.p1.attacks[0].currentPp).toBe(15);
    expect(state.pokemonTeam.p2.currentHP).toBe(25);
    expect(state.pokemonTeam.p2.attacks[0].currentPp).toBe(2);

    // Undo restores money and Sparky's prior HP/status/PP
    expect(await screen.findByRole("status")).toHaveTextContent("−50 PD");
    await user.click(screen.getByRole("button", { name: "Undo" }));

    const undone = useAppStore.getState();
    expect(undone.trainer?.pokedollars).toBe(75);
    expect(undone.pokemonTeam.p1.currentHP).toBe(10);
    expect(undone.pokemonTeam.p1.status).toBe("paralyzed");
    expect(undone.pokemonTeam.p1.attacks[0].currentPp).toBe(3);
  });

  it("completes a free Long Rest for Trainer and Party and undoes cleanly", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 200, currentHP: 10, maxHP: 50 }),
      pokemonTeam: {
        p1: makePokemon({
          nickname: "Sparky",
          species: "Pikachu",
          currentHP: 0,
          maxHP: 40,
          attacks: [makeAttack({ name: "Thunderbolt", currentPp: 0, maxPp: 15 })],
        }),
      },
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Rest or visit Poké Center" }));
    const dialog = screen.getByRole("dialog", { name: "Rest & Recovery" });

    await user.click(within(dialog).getByRole("button", { name: /Long Rest/ }));
    expect(within(dialog).getByText("10/50 → 50/50")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Take Long Rest" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    const state = useAppStore.getState();
    expect(state.trainer?.currentHP).toBe(50);
    expect(state.trainer?.pokedollars).toBe(200);
    expect(state.pokemonTeam.p1.currentHP).toBe(40);
    expect(state.pokemonTeam.p1.attacks[0].currentPp).toBe(15);

    expect(await screen.findByRole("status")).toHaveTextContent("Completed Long Rest");
    await user.click(screen.getByRole("button", { name: "Undo" }));

    const undone = useAppStore.getState();
    expect(undone.trainer?.currentHP).toBe(10);
    expect(undone.pokemonTeam.p1.currentHP).toBe(0);
    expect(undone.pokemonTeam.p1.attacks[0].currentPp).toBe(0);
  });
});
