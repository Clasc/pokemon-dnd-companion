"use client";

import { Button } from "@/components/shared/ui/Button";
import { Sheet } from "@/components/shared/ui/Sheet";
import { useAuth } from "./AuthContext";

export function ImportLocalSaveSheet() {
  const { pendingImport, resolveImportChoice } = useAuth();
  const open = pendingImport !== null;

  const trainer = pendingImport?.trainer ?? null;
  const teamIds = pendingImport ? Object.keys(pendingImport.pokemonTeam) : [];

  return (
    <Sheet
      open={open}
      onClose={() => resolveImportChoice("fresh")}
      title="Import your local save?"
      subtitle="Your Google account doesn't have a cloud save yet."
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={() => resolveImportChoice("fresh")}>
            Start fresh
          </Button>
          <Button variant="primary" className="flex-[1.5]" onClick={() => resolveImportChoice("import")}>
            Import local save
          </Button>
        </div>
      }
    >
      {pendingImport ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4">
            <p className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">Local save found on this device</p>
            <p className="font-display mt-1 text-xl font-semibold text-ink">
              {trainer ? `${trainer.name} · Lv ${trainer.level}` : "No trainer yet"}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              {teamIds.length} Pokémon ·{" "}
              {trainer ? `${trainer.pokedollars.toLocaleString("en-US")} Pokédollars` : "0 Pokédollars"}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            <span className="font-semibold text-ink">Import local save</span> copies this save into your Google account so it
            syncs to every device you sign into. <span className="font-semibold text-ink">Start fresh</span> creates an empty
            cloud save instead and leaves this device&apos;s old file unused.
          </p>
        </div>
      ) : null}
    </Sheet>
  );
}
