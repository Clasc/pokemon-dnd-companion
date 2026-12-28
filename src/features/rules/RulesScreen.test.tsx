import { render, screen, within } from "@testing-library/react";
import RulesScreen from "./RulesScreen";

describe("RulesScreen — tabletop house rulebook", () => {
  it("renders all 7 rule chapters and top anchor links resolve to real sections", () => {
    render(<RulesScreen />);

    expect(screen.getByRole("heading", { name: "Pokémon + D&D House Rules" })).toBeInTheDocument();

    const headings = [
      "What changes from D&D?",
      "Trainers, teams, ability scores & AC",
      "Moves, PP, Move Bonus & d20 triggers",
      "Pokémon types & damage multipliers",
      "House status conditions, stacking & fainting",
      "Levels, Medium Fast XP & DM-set growth",
      "Pokédollars, Poké Centers & bag items",
    ];
    for (const h of headings) {
      expect(screen.getByRole("heading", { name: h })).toBeInTheDocument();
    }

    const nav = screen.getByRole("navigation", { name: "Rules chapters" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(7);
    for (const link of links) {
      const href = link.getAttribute("href") ?? "";
      expect(href.startsWith("#")).toBe(true);
      expect(document.getElementById(href.slice(1))).not.toBeNull();
    }
  });

  it("states the user-confirmed tabletop rulings and real campaign move examples", () => {
    render(<RulesScreen />);

    expect(screen.getByText(/Move Bonus is not extra damage/)).toBeInTheDocument();
    expect(screen.getByText(/d20 \+ ability mod \+ proficiency \+ Move Bonus vs AC/)).toBeInTheDocument();
    expect(screen.getByText(/unmodified natural number on the d20 face/)).toBeInTheDocument();
    expect(screen.getAllByText(/50 Pokédollars \(PD\) per Pokémon/).length).toBeGreaterThan(0);
    expect(screen.getByText(/1 active Pokémon per Trainer/)).toBeInTheDocument();
    expect(screen.getAllByText(/Paralyze on 20/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Asleep on 16\+ Con save fail/).length).toBeGreaterThan(0);
    expect(screen.getByText(/all of its conditions end immediately/)).toBeInTheDocument();

    // Verbatim campaign status summary preserved
    expect(
      screen.getByText("Takes damage at end of turn; physical attack is reduced."),
    ).toBeInTheDocument();
  });

  it("contains zero app-operation instructions (pure tabletop rules, not an app manual)", () => {
    const { container } = render(<RulesScreen />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\b(tap|button|buttons|toast|toasts|sheet|sheets)\b/i);
  });

  it("computes XP table cells from xp helpers (L1 = 7 XP to next, 1 total)", () => {
    render(<RulesScreen />);
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    // rows[0] is header, rows[1] is level 1
    expect(within(rows[1]).getAllByRole("cell").map((c) => c.textContent)).toEqual(["1", "7", "1"]);
    expect(within(rows[2]).getAllByRole("cell").map((c) => c.textContent)).toEqual(["2", "19", "8"]);
  });
});
