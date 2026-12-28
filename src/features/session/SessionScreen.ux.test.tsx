import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SessionScreen from "@/features/session/SessionScreen";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makeTrainer } from "@/fixtures";
import { clearPokeapiCache } from "@/lib/pokeapi";

const originalFetch = global.fetch;

beforeEach(() => {
  clearPokeapiCache();
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ results: [] }),
  } as unknown as Response)) as unknown as typeof fetch;
});

afterEach(() => {
  global.fetch = originalFetch;
});

function renderSession() {
  return render(
    <ToastProvider>
      <SessionScreen />
    </ToastProvider>,
  );
}

describe("UX polish", () => {
  it("lowering Trainer Max HP below Current HP auto-clamps Current HP and saves without errors", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ name: "Ash", currentHP: 43, maxHP: 58 }),
      pokemonTeam: {},
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: "Edit trainer profile for Ash" }));
    const dialog = screen.getByRole("dialog", { name: "Trainer profile" });

    await user.clear(within(dialog).getByLabelText(/Max HP/));
    await user.type(within(dialog).getByLabelText(/Max HP/), "40");
    await user.tab(); // blur Max HP field -> syncs Current HP once typing is finished

    expect(within(dialog).getByLabelText(/Current HP/)).toHaveValue(40);

    await user.click(within(dialog).getByRole("button", { name: "Save trainer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer).toMatchObject({ maxHP: 40, currentHP: 40 });
  });

  it("Money quick-amount chips mark the selected chip with aria-pressed", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 2500 }),
      pokemonTeam: {},
    });
    renderSession();

    await user.click(screen.getByRole("button", { name: /open money controls/ }));
    const dialog = screen.getByRole("dialog", { name: "Pokédollars" });

    const chip500 = within(dialog).getByRole("button", { name: "500" });
    const chip100 = within(dialog).getByRole("button", { name: "100" });
    expect(chip500).toHaveAttribute("aria-pressed", "false");

    await user.click(chip500);
    expect(chip500).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByLabelText(/Amount/)).toHaveValue(500);

    await user.click(chip100);
    expect(chip100).toHaveAttribute("aria-pressed", "true");
    expect(chip500).toHaveAttribute("aria-pressed", "false");
  });
});
