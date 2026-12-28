import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SaveMenu } from "./SaveMenu";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import { makePokemon, makeTrainer } from "@/fixtures";

function renderMenu() {
  return render(
    <ToastProvider>
      <SaveMenu />
    </ToastProvider>,
  );
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Save and data options" }));
  return screen.getByRole("menu");
}

function fileWith(contents: string, name = "save.json"): File {
  // jsdom's File lacks Blob.text(), so hand the handler a file-like object.
  return { name, text: async () => contents } as unknown as File;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("SaveMenu — export", () => {
  it("downloads a save file and confirms with a toast", async () => {
    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const user = userEvent.setup();
    useAppStore.setState({ trainer: makeTrainer(), pokemonTeam: {} });
    renderMenu();

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Export save (.json)" }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Exported backup file",
    );
    expect(screen.queryByRole("menu")).toBeNull();
    expect(useAppStore.getState().trainer?.name).toBe("Red");
  });
});

describe("SaveMenu — reset", () => {
  it("keeps data on Cancel and clears everything on Reset everything", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer(),
      pokemonTeam: { p1: makePokemon({ nickname: "Sparky" }) },
    });
    renderMenu();

    // Cancel leaves the save untouched.
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Reset all data" }));
    let dialog = screen.getByRole("dialog", { name: "Reset all data?" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer?.name).toBe("Red");
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(1);

    // Confirm wipes both trainer and party.
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Reset all data" }));
    dialog = screen.getByRole("dialog", { name: "Reset all data?" });
    await user.click(within(dialog).getByRole("button", { name: "Reset everything" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer).toBeNull();
    expect(useAppStore.getState().pokemonTeam).toEqual({});
    expect(await screen.findByRole("status")).toHaveTextContent("Cleared local save data");
  });
});

describe("SaveMenu — import", () => {
  it("previews an incoming save and replaces the current one on confirm", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ name: "Red" }),
      pokemonTeam: { p1: makePokemon({ nickname: "Sparky" }) },
    });
    const { container } = renderMenu();

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Import save…" }));

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();

    const incoming = JSON.stringify({
      app: "pokemon-dnd-companion",
      schemaVersion: 2,
      data: {
        trainer: { name: "Blue", level: 5, maxHP: 40, currentHP: 40, pokedollars: 777 },
        pokemonTeam: {},
      },
    });
    fireEvent.change(fileInput!, { target: { files: [fileWith(incoming)] } });

    const dialog = await screen.findByRole("dialog", { name: "Import backup?" });
    expect(dialog).toHaveTextContent("Blue · Lv 5");
    expect(dialog).toHaveTextContent("0 Pokémon");

    await user.click(within(dialog).getByRole("button", { name: "Import save" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer).toMatchObject({
      name: "Blue",
      level: 5,
      pokedollars: 777,
    });
    expect(useAppStore.getState().pokemonTeam).toEqual({});
    expect(await screen.findByRole("status")).toHaveTextContent("Backup imported");
  });

  it("rejects invalid JSON with an alert toast and leaves the save untouched", async () => {
    const user = userEvent.setup();
    useAppStore.setState({
      trainer: makeTrainer({ name: "Red" }),
      pokemonTeam: { p1: makePokemon({ nickname: "Sparky" }) },
    });
    const { container } = renderMenu();

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Import save…" }));

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
    fireEvent.change(fileInput!, {
      target: { files: [fileWith("{ this is not json", "broken.json")] },
    });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "That file isn't valid JSON. Choose a backup file exported from this app.",
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(useAppStore.getState().trainer?.name).toBe("Red");
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual(["p1"]);
  });
});

describe("SaveMenu — keyboard", () => {
  it("closes on Escape and returns focus to the trigger button", async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByRole("button", { name: "Save and data options" });
    await openMenu(user);
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
