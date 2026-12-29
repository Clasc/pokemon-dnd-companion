"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store";
import { useHasHydrated } from "@/store/useHasHydrated";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import {
  BagSheet,
  HpSheet,
  MoneySheet,
  PokemonSheet,
  RestSheet,
  StatusSheet,
  TrainerSheet,
  XpSheet,
  AttackSheet,
} from "@/features/sheets";
import { MAX_PARTY_SIZE } from "@/utils/pokemon";
import { Onboarding } from "./components/Onboarding";
import { PokemonCard } from "./components/PokemonCard";
import { TrainerStrip } from "./components/TrainerStrip";

type ActiveSheet =
  | { kind: "none" }
  | { kind: "trainer" }
  | { kind: "trainer-hp" }
  | { kind: "money" }
  | { kind: "bag" }
  | { kind: "rest" }
  | { kind: "add-pokemon" }
  | { kind: "pokemon"; id: string }
  | { kind: "pokemon-hp"; id: string }
  | { kind: "pokemon-xp"; id: string }
  | { kind: "pokemon-status"; id: string }
  | { kind: "attack-add"; pokemonId: string }
  | { kind: "attack-edit"; pokemonId: string; index: number };

export default function SessionScreen() {
  const hydrated = useHasHydrated();
  const trainer = useAppStore((s) => s.trainer);
  const pokemonIds = useAppStore(useShallow((s) => Object.keys(s.pokemonTeam)));
  const anyPpSpent = useAppStore((s) =>
    Object.values(s.pokemonTeam).some((p) => p.attacks.some((a) => a.currentPp < a.maxPp)),
  );

  const restoreAllPartyPP = useAppStore((s) => s.restoreAllPartyPP);
  const restorePartyPPSnapshot = useAppStore((s) => s.restorePartyPPSnapshot);
  const { showToast } = useToast();

  const [sheet, setSheet] = useState<ActiveSheet>({ kind: "none" });
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasTrainer = Boolean(trainer);
  useEffect(() => {
    if (!hydrated) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [hasTrainer, hydrated]);

  const closeSheet = useCallback(() => setSheet({ kind: "none" }), []);

  const openDetails = useCallback((id: string) => setSheet({ kind: "pokemon", id }), []);
  const openHp = useCallback((id: string) => setSheet({ kind: "pokemon-hp", id }), []);
  const openXp = useCallback((id: string) => setSheet({ kind: "pokemon-xp", id }), []);
  const openStatus = useCallback((id: string) => setSheet({ kind: "pokemon-status", id }), []);
  const openAttackAdd = useCallback((pokemonId: string) => setSheet({ kind: "attack-add", pokemonId }), []);
  const openAttackEdit = useCallback(
    (pokemonId: string, index: number) => setSheet({ kind: "attack-edit", pokemonId, index }),
    [],
  );

  const handleSelectPartyMember = (id: string) => {
    document.getElementById(`pokemon-card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightId(null), 1000);
  };

  const handleRestoreAllPP = () => {
    const snapshot = restoreAllPartyPP();
    showToast("Restored PP for your whole party", {
      variant: "success",
      action: { label: "Undo", onClick: () => restorePartyPPSnapshot(snapshot) },
    });
  };

  if (!hydrated) {
    return <SessionSkeleton />;
  }

  if (!trainer) {
    return <Onboarding />;
  }

  const partyFull = pokemonIds.length >= MAX_PARTY_SIZE;

  return (
    <div className="mx-auto max-w-6xl px-3 pt-4 pb-10 sm:px-6 sm:pt-6">
      <div className="space-y-5 sm:space-y-6">
        <TrainerStrip
          onOpenProfile={() => setSheet({ kind: "trainer" })}
          onOpenHp={() => setSheet({ kind: "trainer-hp" })}
          onOpenMoney={() => setSheet({ kind: "money" })}
          onOpenBag={() => setSheet({ kind: "bag" })}
          onSelectPartyMember={handleSelectPartyMember}
          onAddPokemon={() => {
            if (!partyFull) setSheet({ kind: "add-pokemon" });
          }}
        />

        <section aria-label="Pokémon party">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex shrink-0 items-center gap-2">
              <h1 className="font-display text-xl font-semibold whitespace-nowrap text-ink sm:text-2xl">
                Party
              </h1>
              <span className="tabular rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-ink-muted">
                {pokemonIds.length}/{MAX_PARTY_SIZE}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {anyPpSpent ? (
                <Button variant="secondary" size="sm" onClick={handleRestoreAllPP} className="px-2.5 sm:px-3">
                  <Icon name="refresh" size={14} /> Restore PP
                </Button>
              ) : null}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSheet({ kind: "rest" })}
                aria-label="Rest or visit Poké Center"
                className="px-2.5 sm:px-3"
              >
                <Icon name="heart" size={14} /> Rest
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={partyFull}
                onClick={() => setSheet({ kind: "add-pokemon" })}
                className="px-2.5 sm:px-4"
              >
                <Icon name="plus" size={15} /> {partyFull ? "Full (6/6)" : "Add Pokémon"}
              </Button>
            </div>
          </div>

          {pokemonIds.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/80 px-6 py-12 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-accent-soft text-accent">
                <Icon name="pokeball" size={34} />
              </span>
              <h2 className="font-display mt-4 text-xl font-semibold text-ink">No Pokémon in your party yet</h2>
              <p className="mt-1.5 max-w-sm text-sm text-ink-muted">
                Add your first partner to track HP, PP, XP, and conditions right from this page.
              </p>
              <Button
                variant="primary"
                size="lg"
                className="mt-6"
                onClick={() => setSheet({ kind: "add-pokemon" })}
              >
                <Icon name="plus" size={18} /> Add your first Pokémon
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pokemonIds.map((id) => (
                <PokemonCard
                  key={id}
                  id={id}
                  highlighted={highlightId === id}
                  onOpenDetails={openDetails}
                  onOpenHp={openHp}
                  onOpenXp={openXp}
                  onOpenStatus={openStatus}
                  onOpenAttackAdd={openAttackAdd}
                  onOpenAttackEdit={openAttackEdit}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Active play sheets — only the active one is mounted */}
      {sheet.kind === "trainer" ? <TrainerSheet open onClose={closeSheet} /> : null}
      {sheet.kind === "trainer-hp" ? <HpSheet open onClose={closeSheet} target={{ type: "trainer" }} /> : null}
      {sheet.kind === "money" ? <MoneySheet open onClose={closeSheet} /> : null}
      {sheet.kind === "bag" ? <BagSheet open onClose={closeSheet} /> : null}
      {sheet.kind === "rest" ? <RestSheet open onClose={closeSheet} /> : null}
      {sheet.kind === "add-pokemon" ? <PokemonSheet open onClose={closeSheet} /> : null}
      {sheet.kind === "pokemon" ? <PokemonSheet open onClose={closeSheet} pokemonId={sheet.id} /> : null}
      {sheet.kind === "pokemon-hp" ? (
        <HpSheet open onClose={closeSheet} target={{ type: "pokemon", id: sheet.id }} />
      ) : null}
      {sheet.kind === "pokemon-xp" ? (
        <XpSheet open onClose={closeSheet} pokemonId={sheet.id} onOpenDetails={openDetails} />
      ) : null}
      {sheet.kind === "pokemon-status" ? (
        <StatusSheet open onClose={closeSheet} pokemonId={sheet.id} />
      ) : null}
      {sheet.kind === "attack-add" ? (
        <AttackSheet open onClose={closeSheet} pokemonId={sheet.pokemonId} mode="add" />
      ) : null}
      {sheet.kind === "attack-edit" ? (
        <AttackSheet
          open
          onClose={closeSheet}
          pokemonId={sheet.pokemonId}
          mode="edit"
          index={sheet.index}
        />
      ) : null}
    </div>
  );
}

function SessionSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6" aria-label="Loading your session">
      <div className="motion-safe:animate-pulse space-y-5">
        <div className="h-44 rounded-3xl border border-line bg-surface" />
        <div className="h-8 w-40 rounded-lg bg-surface-subtle" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-80 rounded-3xl border border-line bg-surface" />
          <div className="h-80 rounded-3xl border border-line bg-surface" />
        </div>
      </div>
    </div>
  );
}
