import { describe, expect, it } from "vitest";
import {
  BUSINESS_TYPES,
  createInitialState,
  hireEmployee,
  upgradeInterior,
  upgradeKitchen,
  upgradeSeats,
} from "../src/simulation";
import {
  STORE_SCENE_THEMES,
  buildStoreSceneModel,
  getSceneFurnitureCount,
  renderSceneFallback,
} from "../src/storeScene";

describe("store scene model", () => {
  it("gives every business type its own scene theme", () => {
    const backgrounds = BUSINESS_TYPES.map((type) => STORE_SCENE_THEMES[type.id].background);
    const accents = BUSINESS_TYPES.map((type) => STORE_SCENE_THEMES[type.id].accent);
    expect(new Set(backgrounds).size).toBe(BUSINESS_TYPES.length);
    expect(new Set(accents).size).toBe(BUSINESS_TYPES.length);
  });

  it("increases furniture count with seat upgrades for every business type", () => {
    for (const type of BUSINESS_TYPES) {
      const levelOne = getSceneFurnitureCount(type.id, 1);
      const levelTwo = getSceneFurnitureCount(type.id, 2);
      const levelThree = getSceneFurnitureCount(type.id, 3);
      expect(levelTwo).toBeGreaterThan(levelOne);
      expect(levelThree).toBeGreaterThan(levelTwo);
    }
  });

  it("reflects employees, roles, and manager in the scene model", () => {
    let state = createInitialState("restaurant");
    const initial = buildStoreSceneModel(state);
    expect(initial.staff.serviceCount + initial.staff.kitchenCount).toBe(state.employees.length);
    expect(initial.staff.manager).toBe(false);

    const hired = hireEmployee(state, "kitchen");
    expect(hired.employee).not.toBeNull();
    state = {
      ...hired.state,
      manager: { name: "테스트 매니저", dailyWage: 200, hiredOn: state.day },
    };
    const updated = buildStoreSceneModel(state);
    expect(updated.staff.kitchenCount).toBe(1);
    expect(updated.staff.manager).toBe(true);
    expect(updated.staff.roles).toHaveLength(state.employees.length);
    expect(updated.summaryText).toContain("매니저");
  });

  it("reflects seat, kitchen, and interior upgrades", () => {
    const base = createInitialState("cafe");
    const seat = upgradeSeats(base);
    const kitchen = upgradeKitchen(seat.state);
    const interior = upgradeInterior(kitchen.state);
    expect(seat.upgraded).toBe(true);
    expect(kitchen.upgraded).toBe(true);
    expect(interior.upgraded).toBe(true);

    const before = buildStoreSceneModel(base);
    const after = buildStoreSceneModel(interior.state);
    expect(after.facilities.seatLevel).toBe(2);
    expect(after.facilities.kitchenLevel).toBe(2);
    expect(after.facilities.interiorLevel).toBe(2);
    expect(after.facilities.furnitureCount).toBeGreaterThan(before.facilities.furnitureCount);
    expect(after.facilities.seatName).not.toBe(before.facilities.seatName);
    expect(after.summaryText).toContain("Lv.2");
  });

  it("reflects store label, open status, risk status, and closure", () => {
    const state = createInitialState("factory");
    const branch = buildStoreSceneModel(state, { storeLabel: "2호점" });
    expect(branch.storeLabel).toBe("2호점");
    expect(branch.businessType).toBe("factory");
    expect(branch.status).toBe("healthy");
    expect(branch.statusLabel).toBe("영업 중");

    const critical = buildStoreSceneModel(state, {
      health: { level: "critical", label: "폐업 위험 · 2일 남음" },
    });
    expect(critical.status).toBe("critical");
    expect(critical.statusLabel).toBe("폐업 위험");

    const closed = buildStoreSceneModel({ ...state, closedOn: 5 });
    expect(closed.status).toBe("closed");
    expect(closed.statusLabel).toBe("폐업");
    expect(closed.ariaLabel).toContain("폐업");
  });

  it("renders a readable fallback with type, status, staff, and facilities", () => {
    const model = buildStoreSceneModel(createInitialState("mart"), { storeLabel: "2호점" });
    const html = renderSceneFallback(model, "unsupported");
    expect(html).toContain('data-scene-fallback="unsupported"');
    expect(html).toContain("3D 화면을 표시할 수 없어요");
    expect(html).toContain("마트 · 2호점");
    expect(html).toContain(model.statusLabel);
    expect(html).toContain(`${model.staff.serviceCount + model.staff.kitchenCount}명`);
    expect(html).toContain("진열대 1");
    expect(html).toContain("냉장 창고 1");
    expect(html).toContain("매장 환경 1");

    const lost = renderSceneFallback(model, "context-lost");
    expect(lost).toContain("3D 그래픽 연결이 끊겨");
  });
});
