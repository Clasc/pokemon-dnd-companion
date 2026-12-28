import type { PokemonTeam } from "./pokemon";
import type { Trainer } from "./trainer";

export interface SaveData {
  trainer: Trainer | null;
  pokemonTeam: PokemonTeam;
}

export interface SaveFileEnvelope {
  app: "pokemon-dnd-companion";
  schemaVersion: 2;
  exportedAt: string;
  data: SaveData;
}
