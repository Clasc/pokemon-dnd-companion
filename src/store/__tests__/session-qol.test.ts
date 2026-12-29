import { makeAttack, makePokemon, makeTrainer } from "@/fixtures";
import { parseSaveText, serializeSave } from "@/lib/backup";
import { useAppStore } from "@/store";
import { normalizeSaveData } from "@/store/migrate";
import { POKE_CENTER_COST_PER_POKEMON } from "@/utils/pokemon";

describe("activePokemonId store invariants", () => {
  it("sets, switches, and clears activePokemonId while rejecting missing or fainted Pokémon", () => {
    const p1 = useAppStore.getState().addPokemon({ species: "Pikachu", maxHP: 40, currentHP: 40 })!;
    const p2 = useAppStore.getState().addPokemon({ species: "Charmander", maxHP: 30, currentHP: 30 })!;
    const p3 = useAppStore.getState().addPokemon({ species: "Squirtle", maxHP: 30, currentHP: 0 })!;

    useAppStore.getState().setActivePokemon(p1);
    expect(useAppStore.getState().activePokemonId).toBe(p1);

    useAppStore.getState().setActivePokemon(p2);
    expect(useAppStore.getState().activePokemonId).toBe(p2);

    // Fainted or unknown IDs cannot become active
    useAppStore.getState().setActivePokemon(p3);
    expect(useAppStore.getState().activePokemonId).toBe(p2);
    useAppStore.getState().setActivePokemon("non-existent");
    expect(useAppStore.getState().activePokemonId).toBe(p2);

    // Clearing works
    useAppStore.getState().setActivePokemon(undefined);
    expect(useAppStore.getState().activePokemonId).toBeUndefined();
  });

  it("clears activePokemonId when the active Pokémon faints via HP or updatePokemon", () => {
    const p1 = useAppStore.getState().addPokemon({ species: "Pikachu", maxHP: 20, currentHP: 20 })!;
    useAppStore.getState().setActivePokemon(p1);
    expect(useAppStore.getState().activePokemonId).toBe(p1);

    useAppStore.getState().modifyPokemonHP(p1, -20);
    expect(useAppStore.getState().activePokemonId).toBeUndefined();

    // Heal back, re-activate, then faint via updatePokemon
    useAppStore.getState().setPokemonHP(p1, 10);
    useAppStore.getState().setActivePokemon(p1);
    useAppStore.getState().updatePokemon(p1, { currentHP: 0 });
    expect(useAppStore.getState().activePokemonId).toBeUndefined();
  });

  it("clears activePokemonId on removePokemon and restores it on Undo when slot is free", () => {
    const p1 = useAppStore.getState().addPokemon({ species: "Pikachu", maxHP: 20, currentHP: 20 })!;
    useAppStore.getState().setActivePokemon(p1);

    const removed = useAppStore.getState().removePokemon(p1);
    expect(removed?.wasActive).toBe(true);
    expect(useAppStore.getState().activePokemonId).toBeUndefined();

    useAppStore.getState().restorePokemon(p1, removed!.pokemon, removed!.index, removed!.wasActive);
    expect(useAppStore.getState().activePokemonId).toBe(p1);
  });

  it("persists, migrates, and round-trips activePokemonId in backups while stripping invalid targets", () => {
    useAppStore.setState({
      trainer: makeTrainer(),
      pokemonTeam: {
        a: makePokemon({ species: "Pikachu", currentHP: 20, maxHP: 20 }),
        b: makePokemon({ species: "Squirtle", currentHP: 0, maxHP: 20 }),
      },
      activePokemonId: "a",
    });

    const json = serializeSave({
      trainer: useAppStore.getState().trainer,
      pokemonTeam: useAppStore.getState().pokemonTeam,
      activePokemonId: useAppStore.getState().activePokemonId,
    });
    const parsed = parseSaveText(json);
    expect(parsed.activePokemonId).toBe("a");

    // Fainted or missing activePokemonId is dropped on normalize
    expect(
      normalizeSaveData({
        trainer: null,
        pokemonTeam: { b: makePokemon({ species: "Squirtle", currentHP: 0, maxHP: 20 }) },
        activePokemonId: "b",
      }).activePokemonId,
    ).toBeUndefined();
    expect(
      normalizeSaveData({
        trainer: null,
        pokemonTeam: {},
        activePokemonId: "missing",
      }).activePokemonId,
    ).toBeUndefined();
  });
});

describe("visitPokeCenter and takeLongRest", () => {
  it("heals only selected Pokémon, charges 50 PD each, rejects overspend, and undoes cleanly", () => {
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 75, currentHP: 20, maxHP: 50 }),
      pokemonTeam: {
        p1: makePokemon({
          species: "Pikachu",
          currentHP: 10,
          maxHP: 40,
          status: "paralyzed",
          attacks: [makeAttack({ name: "Thunderbolt", currentPp: 2, maxPp: 15 })],
        }),
        p2: makePokemon({
          species: "Charmander",
          currentHP: 5,
          maxHP: 30,
          confused: true,
          attacks: [makeAttack({ name: "Ember", currentPp: 1, maxPp: 25 })],
        }),
      },
      activePokemonId: "p1",
    });

    // Cannot afford 2 Pokémon (100 PD > 75 PD)
    expect(useAppStore.getState().visitPokeCenter(["p1", "p2"])).toBeNull();
    expect(useAppStore.getState().trainer?.pokedollars).toBe(75);
    expect(useAppStore.getState().pokemonTeam.p1.currentHP).toBe(10);

    // Can afford 1 Pokémon (50 PD <= 75 PD)
    const res = useAppStore.getState().visitPokeCenter(["p1", "p1"]); // duplicate id deduped
    expect(res).not.toBeNull();
    expect(res?.count).toBe(1);
    expect(res?.cost).toBe(POKE_CENTER_COST_PER_POKEMON);

    const after = useAppStore.getState();
    expect(after.trainer?.pokedollars).toBe(25);
    expect(after.pokemonTeam.p1.currentHP).toBe(40);
    expect(after.pokemonTeam.p1.status).toBeUndefined();
    expect(after.pokemonTeam.p1.attacks[0].currentPp).toBe(15);
    // Unselected p2 untouched; trainer HP untouched
    expect(after.pokemonTeam.p2.currentHP).toBe(5);
    expect(after.pokemonTeam.p2.confused).toBe(true);
    expect(after.pokemonTeam.p2.attacks[0].currentPp).toBe(1);
    expect(after.trainer?.currentHP).toBe(20);

    // Undo restores everything
    useAppStore.getState().restoreRecoverySnapshot(res!.snapshot);
    const undone = useAppStore.getState();
    expect(undone.trainer?.pokedollars).toBe(75);
    expect(undone.pokemonTeam.p1.currentHP).toBe(10);
    expect(undone.pokemonTeam.p1.status).toBe("paralyzed");
    expect(undone.pokemonTeam.p1.attacks[0].currentPp).toBe(2);
  });

  it("supports PP-only Poké Center visit when healHpAndStatus is false", () => {
    useAppStore.setState({
      trainer: makeTrainer({ pokedollars: 100 }),
      pokemonTeam: {
        p1: makePokemon({
          species: "Pikachu",
          currentHP: 12,
          maxHP: 40,
          status: "burned",
          attacks: [makeAttack({ name: "Thunderbolt", currentPp: 3, maxPp: 15 })],
        }),
      },
    });

    const res = useAppStore.getState().visitPokeCenter(["p1"], { healHpAndStatus: false });
    expect(res?.cost).toBe(50);
    const p1 = useAppStore.getState().pokemonTeam.p1;
    expect(p1.attacks[0].currentPp).toBe(15);
    expect(p1.currentHP).toBe(12);
    expect(p1.status).toBe("burned");
  });

  it("takeLongRest restores trainer HP, revives fainted Pokémon, clears conditions, refills PP, and undoes cleanly", () => {
    useAppStore.setState({
      trainer: makeTrainer({ currentHP: 12, maxHP: 50, pokedollars: 120 }),
      pokemonTeam: {
        p1: makePokemon({
          species: "Pikachu",
          currentHP: 15,
          maxHP: 40,
          status: "poisoned",
          flinching: true,
          attacks: [makeAttack({ name: "Thunderbolt", currentPp: 4, maxPp: 15 })],
        }),
        p2: makePokemon({
          species: "Squirtle",
          currentHP: 0,
          maxHP: 35,
          attacks: [makeAttack({ name: "Water Gun", currentPp: 0, maxPp: 25 })],
        }),
      },
      activePokemonId: "p1",
    });

    const snapshot = useAppStore.getState().takeLongRest();
    expect(snapshot).not.toBeNull();

    const rested = useAppStore.getState();
    expect(rested.trainer?.currentHP).toBe(50);
    expect(rested.trainer?.pokedollars).toBe(120);
    expect(rested.pokemonTeam.p1.currentHP).toBe(40);
    expect(rested.pokemonTeam.p1.status).toBeUndefined();
    expect(rested.pokemonTeam.p1.flinching).toBeUndefined();
    expect(rested.pokemonTeam.p1.attacks[0].currentPp).toBe(15);
    expect(rested.pokemonTeam.p2.currentHP).toBe(35);
    expect(rested.pokemonTeam.p2.attacks[0].currentPp).toBe(25);

    useAppStore.getState().restoreRecoverySnapshot(snapshot!);
    const undone = useAppStore.getState();
    expect(undone.trainer?.currentHP).toBe(12);
    expect(undone.pokemonTeam.p1.currentHP).toBe(15);
    expect(undone.pokemonTeam.p1.status).toBe("poisoned");
    expect(undone.pokemonTeam.p1.flinching).toBe(true);
    expect(undone.pokemonTeam.p1.attacks[0].currentPp).toBe(4);
    expect(undone.pokemonTeam.p2.currentHP).toBe(0);
    expect(undone.pokemonTeam.p2.attacks[0].currentPp).toBe(0);
    expect(undone.activePokemonId).toBe("p1");
  });
});
