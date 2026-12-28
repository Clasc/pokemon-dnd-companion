import { createId } from "../id";

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const originalRandomUUID = globalThis.crypto.randomUUID;
const originalGetRandomValues = globalThis.crypto.getRandomValues;

afterEach(() => {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    configurable: true,
    value: originalRandomUUID,
  });
  Object.defineProperty(globalThis.crypto, "getRandomValues", {
    configurable: true,
    value: originalGetRandomValues,
  });
});

describe("createId", () => {
  it("uses crypto.randomUUID when available (secure contexts & jest.setup)", () => {
    const id = createId();
    expect(UUID_V4_RE.test(id)).toBe(true);
  });

  it("falls back to crypto.getRandomValues with valid RFC 4122 v4 UUIDs when randomUUID is missing", () => {
    Object.defineProperty(globalThis.crypto, "randomUUID", {
      configurable: true,
      value: undefined,
    });

    const ids = new Set(Array.from({ length: 50 }, () => createId()));
    expect(ids.size).toBe(50);
    for (const id of ids) {
      expect(UUID_V4_RE.test(id)).toBe(true);
    }
  });

  it("falls back to Math.random if neither randomUUID nor getRandomValues is available", () => {
    Object.defineProperty(globalThis.crypto, "randomUUID", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(globalThis.crypto, "getRandomValues", {
      configurable: true,
      value: undefined,
    });

    const a = createId();
    const b = createId();
    expect(UUID_V4_RE.test(a)).toBe(true);
    expect(UUID_V4_RE.test(b)).toBe(true);
    expect(a).not.toBe(b);
  });
});
