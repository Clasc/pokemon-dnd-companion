import { render, screen, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReferenceScreen from "./ReferenceScreen";

function renderReference() {
  return render(<ReferenceScreen />);
}

describe("ReferenceScreen — type matchups", () => {
  it("opens on defending type matchups for the default dual type", () => {
    renderReference();

    expect(screen.getByRole("button", { name: "Type Matchups" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Statuses" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(
      screen.getByRole("heading", { name: "Defending as dual type" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "2×" })).toBeInTheDocument();
  });

  it("groups Fire + Flying defenders into 4× Rock and 0× Ground", async () => {
    const user = userEvent.setup();
    renderReference();

    await user.click(screen.getByRole("button", { name: "Clear types" }));
    expect(
      screen.getByRole("heading", { name: "Select defending types" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Fire" }));
    expect(
      screen.getByRole("heading", { name: "Defending as single type" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Flying" }));
    expect(
      screen.getByRole("heading", { name: "Defending as dual type" }),
    ).toBeInTheDocument();

    const quad = screen.getByRole("region", { name: "4×" });
    expect(within(quad).getByText("Rock")).toBeInTheDocument();
    expect(within(quad).getByText("Double weak — takes 4× damage")).toBeInTheDocument();

    const immune = screen.getByRole("region", { name: "0×" });
    expect(within(immune).getByText("Ground")).toBeInTheDocument();
  });

  it("keeps 1× neutral types hidden until the checkbox reveals them", async () => {
    const user = userEvent.setup();
    renderReference();

    expect(screen.queryByRole("region", { name: "1×" })).toBeNull();

    await user.click(screen.getByRole("checkbox", { name: "Show 1× neutral types" }));
    expect(screen.getByRole("region", { name: "1×" })).toBeInTheDocument();
  });

  it("switches to attacking mode with Electric hitting Ground at 0×", async () => {
    const user = userEvent.setup();
    renderReference();

    const attacking = screen.getByRole("button", { name: "Attacking (1 type)" });
    await user.click(attacking);
    expect(attacking).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.queryByRole("heading", { name: "Defending as dual type" }),
    ).toBeNull();

    await user.click(screen.getByRole("button", { name: "Electric" }));
    expect(screen.getByRole("heading", { name: "Attacking with" })).toBeInTheDocument();

    const immune = screen.getByRole("region", { name: "0×" });
    expect(within(immune).getByText("Ground")).toBeInTheDocument();

    const superEffective = screen.getByRole("region", { name: "2×" });
    expect(within(superEffective).getByText("Water")).toBeInTheDocument();
    expect(within(superEffective).getByText("Flying")).toBeInTheDocument();
  });
});

describe("ReferenceScreen — other sections", () => {
  it("shows homebrew status summaries under Statuses", async () => {
    const user = userEvent.setup();
    renderReference();

    await user.click(screen.getByRole("button", { name: "Statuses" }));
    expect(screen.getByRole("button", { name: "Statuses" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Burned")).toBeInTheDocument();
    expect(
      screen.getByText("Takes damage at end of turn; physical attack is reduced."),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Confused").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Primary").length).toBeGreaterThan(0);
  });

  it("computes ability modifiers and AC from a score", async () => {
    const user = userEvent.setup();
    renderReference();

    await user.click(screen.getByRole("button", { name: "Abilities & AC" }));

    const score = screen.getByLabelText("Ability score");
    expect(score).toHaveValue(14);

    const modifierCard = screen.getByText("Modifier").parentElement;
    expect(modifierCard).toHaveTextContent("+2");

    await user.clear(score);
    await user.type(score, "16");
    expect(modifierCard).toHaveTextContent("+3");
    expect(screen.getByText("AC if DEX").parentElement).toHaveTextContent("13");
  });

  it("lists proficiency tiers and XP-to-next for each level", async () => {
    const user = userEvent.setup();
    renderReference();

    await user.click(screen.getByRole("button", { name: "Level & XP" }));

    expect(
      screen.getByRole("heading", { name: "Proficiency bonus" }),
    ).toBeInTheDocument();
    const tiers = screen.getAllByRole("listitem");
    expect(tiers[0]).toHaveTextContent("Levels 1–4");
    expect(tiers[0]).toHaveTextContent("+2");

    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(within(rows[1]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "1",
      "7",
      "1",
    ]);
  });
});

describe("ReferenceScreen — hash deep-links", () => {
  afterEach(() => {
    window.location.hash = "";
  });

  it("opens the tab matching location.hash on mount and falls back to types otherwise", () => {
    window.location.hash = "#statuses";
    renderReference();
    expect(screen.getByRole("button", { name: "Statuses" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Type Matchups" })).toHaveAttribute("aria-pressed", "false");
  });

  it("switches tab on hashchange and ignores unknown hashes", () => {
    window.location.hash = "";
    renderReference();
    expect(screen.getByRole("button", { name: "Type Matchups" })).toHaveAttribute("aria-pressed", "true");

    act(() => {
      window.location.hash = "#xp";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(screen.getByRole("button", { name: "Level & XP" })).toHaveAttribute("aria-pressed", "true");

    act(() => {
      window.location.hash = "#not-a-section";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(screen.getByRole("button", { name: "Level & XP" })).toHaveAttribute("aria-pressed", "true");
  });
});
