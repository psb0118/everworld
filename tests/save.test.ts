import { describe, expect, it } from "vitest";
import { createInitialState, placeSupplierOrder, runBusinessDay, type BusinessState } from "../src/simulation";
import {
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  clearSave,
  loadSave,
  migrateSaveData,
  parseSave,
  serializeSave,
  writeSave,
  type SaveStorage,
} from "../src/save";

class MemoryStorage implements SaveStorage {
  readonly values = new Map<string, string>();
  failReads = false;
  failWrites = false;

  getItem(key: string): string | null {
    if (this.failReads) throw new Error("read blocked");
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("write blocked");
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe("save data", () => {
  it("serializes and parses a game state", () => {
    const savedAt = "2026-12-19T01:00:00.000Z";
    const state = runBusinessDay(createInitialState("cafe"));
    const parsed = parseSave(serializeSave(state, savedAt));

    expect(parsed).toEqual({ ok: true, state, savedAt });
  });

  it("keeps a second branch through a save roundtrip", () => {
    const restaurant = createInitialState("restaurant");
    const secondBranch: BusinessState = {
      ...createInitialState("restaurant"),
      businessName: "두 번째 매장",
      districtId: "university",
      day: 4,
    };
    const state: BusinessState = {
      ...restaurant,
      day: 9,
      cash: 12345,
      secondBranch,
    };

    const parsed = parseSave(serializeSave(state, "2026-12-19T01:00:00.000Z"));

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.secondBranch).toEqual(secondBranch);
      expect(parsed.state.cash).toBe(12345);
    }
  });

  it("writes, loads, and clears a save in storage", () => {
    const storage = new MemoryStorage();
    const state = runBusinessDay(createInitialState("restaurant"));
    const savedAt = "2026-12-19T02:30:00.000Z";

    expect(writeSave(storage, state, savedAt)).toEqual({ ok: true, savedAt });
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const envelope = JSON.parse(raw ?? "{}") as Record<string, unknown>;
    expect(envelope.version).toBe(SAVE_VERSION);
    expect(envelope.savedAt).toBe(savedAt);
    expect(loadSave(storage)).toEqual({ ok: true, state, savedAt });

    expect(clearSave(storage)).toBe(true);
    expect(storage.getItem(SAVE_STORAGE_KEY)).toBeNull();
    expect(loadSave(storage)).toMatchObject({ ok: false, reason: "empty" });
  });

  it("rejects empty, broken, and invalid save data", () => {
    const state = createInitialState("restaurant");
    const supplierOrder = placeSupplierOrder(state, "rice", 1).order;
    expect(supplierOrder).not.toBeNull();
    expect(parseSave(null)).toMatchObject({ ok: false, reason: "empty" });
    expect(parseSave("   ")).toMatchObject({ ok: false, reason: "empty" });
    expect(parseSave("{not json")).toMatchObject({ ok: false, reason: "invalid" });
    expect(parseSave("[]")).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(JSON.stringify({ version: SAVE_VERSION, savedAt: "2026-12-19T01:00:00.000Z" })),
    ).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: { ...state, businessType: "unknown" },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: { ...state, day: 0 },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: { ...state, history: "broken" },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: { ...state, cashShortageDays: -1 },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });
    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: { ...state, closedOn: 0 },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });

    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: {
            ...state,
            ingredients: state.ingredients.map((item, index) =>
              index === 0 ? { ...item, quantity: -1 } : item,
            ),
          },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });

    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: {
            ...state,
            ingredientBatches: [{ ...state.ingredientBatches[0], quantity: -1 }],
          },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });

    expect(
      parseSave(
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: "2026-12-19T01:00:00.000Z",
          state: {
            ...state,
            menus: state.menus.map((menu, index) =>
              index === 0
                ? { ...menu, recipe: [{ ...menu.recipe[0], quantity: -1 }] }
                : menu,
            ),
          },
        }),
      ),
    ).toMatchObject({ ok: false, reason: "invalid" });

    if (supplierOrder) {
      expect(
        parseSave(
          JSON.stringify({
            version: SAVE_VERSION,
            savedAt: "2026-12-19T01:00:00.000Z",
            state: {
              ...state,
              supplierOrders: [{ ...supplierOrder, quantity: -1 }],
            },
          }),
        ),
      ).toMatchObject({ ok: false, reason: "invalid" });
    }
  });

  it("migrates version 1 saves with cash risk defaults", () => {
    const state = createInitialState("restaurant");
    const legacyState: Record<string, unknown> = { ...state };
    delete legacyState.cashShortageDays;
    delete legacyState.closedOn;
    const legacyBranch: Record<string, unknown> = { ...createInitialState("restaurant") };
    delete legacyBranch.cashShortageDays;
    delete legacyBranch.closedOn;
    legacyState.secondBranch = legacyBranch;

    const parsed = parseSave(
      JSON.stringify({
        version: 1,
        savedAt: "2026-12-19T01:00:00.000Z",
        state: legacyState,
      }),
    );

    expect(SAVE_VERSION).toBe(3);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.cashShortageDays).toBe(0);
      expect(parsed.state.closedOn).toBeNull();
      expect(parsed.state.yesterdaySettings).toBeNull();
      expect(parsed.state.secondBranch?.cashShortageDays).toBe(0);
      expect(parsed.state.secondBranch?.closedOn).toBeNull();
      expect(parsed.state.secondBranch?.yesterdaySettings).toBeNull();
    }
  });

  it("migrates version 2 saves with empty yesterday settings", () => {
    const state = createInitialState("restaurant");
    const legacyState: Record<string, unknown> = { ...state };
    delete legacyState.yesterdaySettings;
    const legacyBranch: Record<string, unknown> = { ...createInitialState("restaurant") };
    delete legacyBranch.yesterdaySettings;
    legacyState.secondBranch = legacyBranch;

    const parsed = parseSave(
      JSON.stringify({
        version: 2,
        savedAt: "2026-12-19T01:00:00.000Z",
        state: legacyState,
      }),
    );

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.yesterdaySettings).toBeNull();
      expect(parsed.state.secondBranch?.yesterdaySettings).toBeNull();
    }
  });

  it("reports saves made by a newer version separately", () => {
    const state = createInitialState("restaurant");
    const parsed = parseSave(
      JSON.stringify({
        version: SAVE_VERSION + 1,
        savedAt: "2026-12-19T01:00:00.000Z",
        state,
      }),
    );

    expect(parsed).toMatchObject({ ok: false, reason: "newer-version" });
  });

  it("runs version migrations in order until the target version", () => {
    const state = createInitialState("restaurant");
    const raw = {
      version: 1,
      savedAt: "2026-12-19T01:00:00.000Z",
      state: { ...state, cash: 100 },
    };
    const migrations = {
      1: (data: Record<string, unknown>) => ({
        ...data,
        version: 2,
        state: { ...(data.state as Record<string, unknown>), cash: 200 },
      }),
      2: (data: Record<string, unknown>) => ({
        ...data,
        version: 3,
        state: { ...(data.state as Record<string, unknown>), cash: 300 },
      }),
    };

    const migrated = migrateSaveData(raw, 3, migrations);

    expect(migrated?.version).toBe(3);
    expect((migrated?.state as Record<string, unknown>).cash).toBe(300);
    expect(raw.state.cash).toBe(100);
  });

  it("rejects broken or missing migration steps", () => {
    const raw = {
      version: 1,
      savedAt: "2026-12-19T01:00:00.000Z",
      state: createInitialState("restaurant"),
    };

    expect(migrateSaveData(raw, 2, {})).toBeNull();
    expect(
      migrateSaveData(raw, 2, {
        1: (data) => ({ ...data, version: 1 }),
      }),
    ).toBeNull();
    expect(
      migrateSaveData(raw, 2, {
        1: (data) => ({ ...data, version: 3 }),
      }),
    ).toBeNull();
    expect(migrateSaveData({ ...raw, version: 3 }, 2, {})).toBeNull();
  });

  it("handles storage read and write failures safely", () => {
    const storage = new MemoryStorage();
    const state = createInitialState("restaurant");
    storage.failReads = true;
    expect(loadSave(storage)).toMatchObject({ ok: false, reason: "unreadable" });

    storage.failReads = false;
    storage.failWrites = true;
    expect(writeSave(storage, state)).toMatchObject({ ok: false });
  });
});
