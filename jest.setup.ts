import "@testing-library/jest-dom";
import { useAppStore } from "./src/store";

let uuidCounter = 0;
const nextDeterministicUuid = (): string => {
  uuidCounter += 1;
  return `00000000-0000-4000-8000-${String(uuidCounter).padStart(12, "0")}`;
};

Object.defineProperty(globalThis.crypto, "randomUUID", {
  configurable: true,
  value: nextDeterministicUuid,
});

if (typeof window !== "undefined") {
  window.scrollTo = jest.fn();
}

if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

if (typeof URL !== "undefined" && !URL.createObjectURL) {
  URL.createObjectURL = () => "blob:test-url";
}
if (typeof URL !== "undefined" && !URL.revokeObjectURL) {
  URL.revokeObjectURL = () => {};
}

beforeEach(() => {
  uuidCounter = 0;
  window.localStorage.clear();
  window.alert = jest.fn();
  useAppStore.setState({ trainer: null, pokemonTeam: {}, activePokemonId: undefined });
});
