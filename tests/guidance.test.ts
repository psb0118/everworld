import { describe, expect, it } from "vitest";
import {
  AUTO_ORDER_PRESETS,
  BANKRUPTCY_POLICY,
  BUSINESS_TYPES,
  INGREDIENTS,
  applyAutoOrderPreset,
  buyIngredient,
  createInitialState,
  getActiveAutoOrderPreset,
  getDailyChecklist,
  getEstimatedDailyFixedCost,
  getExpansionAccess,
  getFinancialHealth,
  getGoalProgress,
  getRecommendedOrders,
  getRecoveryAdvice,
  openSecondBranch,
  placeRecommendedOrders,
  restoreYesterdaySettings,
  runBusinessDay,
  setAutoOrderRule,
  setExpiryResponse,
  setMenuPrice,
  type BusinessState,
} from "../src/simulation";

function cashCrisisState(): BusinessState {
  let state = createInitialState("restaurant");
  for (const menu of state.menus) state = setMenuPrice(state, menu.id, 6);
  return {
    ...state,
    cash: 50,
    employees: state.employees.map((employee) => ({ ...employee, dailyWage: 200 })),
    manager: { name: "테스트 매니저", dailyWage: 200, hiredOn: 1 },
  };
}

describe("cash shortage and closure risk", () => {
  it("closes the business after three consecutive days of negative cash", () => {
    let state = cashCrisisState();

    state = runBusinessDay(state);
    expect(state.cash).toBeLessThan(0);
    expect(state.cashShortageDays).toBe(1);
    expect(state.closedOn).toBeNull();

    state = runBusinessDay(state);
    expect(state.cash).toBeLessThan(0);
    expect(state.cashShortageDays).toBe(2);
    expect(state.closedOn).toBeNull();

    state = runBusinessDay(state);
    expect(state.cash).toBeLessThan(0);
    expect(state.cashShortageDays).toBe(BANKRUPTCY_POLICY.maxNegativeCashDays);
    expect(state.closedOn).toBe(3);
    expect(state.day).toBe(4);

    const closedState = state;
    expect(runBusinessDay(closedState)).toBe(closedState);
  });

  it("resets the negative cash streak after a positive day", () => {
    const state: BusinessState = {
      ...createInitialState("restaurant"),
      cash: -50,
      cashShortageDays: 2,
    };

    const next = runBusinessDay(state);

    expect(next.cash).toBeGreaterThanOrEqual(0);
    expect(next.cashShortageDays).toBe(0);
    expect(next.closedOn).toBeNull();
  });

  it("classifies cash health from fixed-cost coverage and negative days", () => {
    const base = createInitialState("restaurant");
    const fixedCost = getEstimatedDailyFixedCost(base);
    expect(fixedCost).toBeGreaterThan(0);
    expect(getFinancialHealth(base).level).toBe("healthy");
    expect(getFinancialHealth({ ...base, cash: fixedCost - 1 }).level).toBe("warning");
    expect(getFinancialHealth({ ...base, cash: fixedCost * 2 }).level).toBe("caution");

    const critical = getFinancialHealth({ ...base, cash: -100, cashShortageDays: 2 });
    expect(critical.level).toBe("critical");
    expect(critical.remainingNegativeDays).toBe(1);
    expect(critical.negativeCashDays).toBe(2);
    expect(critical.label).toContain("1일 남음");

    const closed = getFinancialHealth({ ...base, cash: -100, cashShortageDays: 3, closedOn: 5 });
    expect(closed.level).toBe("closed");
    expect(closed.label).toBe("폐업");
    expect(closed.message).toContain("제 5일");
  });

  it("suggests recovery actions for a cash crisis", () => {
    let state: BusinessState = {
      ...createInitialState("restaurant"),
      cash: -20,
      cashShortageDays: 1,
      hygiene: 30,
      manager: { name: "테스트 매니저", dailyWage: 200, hiredOn: 1 },
    };
    state = setAutoOrderRule(state, "rice", { enabled: true });
    state = {
      ...state,
      ingredientBatches: [
        ...state.ingredientBatches,
        { id: "test-soon", ingredientId: "pork", quantity: 1, purchasedOn: 1, expiresOn: 1 },
      ],
    };

    const tips = getRecoveryAdvice(state);
    const ids = tips.map((tip) => tip.id);

    expect(ids).toContain("loan");
    expect(ids).toContain("manager");
    expect(ids).toContain("staff");
    expect(ids).toContain("auto-order");
    expect(ids).toContain("expiry");
    expect(ids).toContain("hygiene");
    expect(tips.find((tip) => tip.id === "loan")?.targetId).toBe("financePanel");
  });

  it("returns prevention guidance after closure", () => {
    const closed: BusinessState = {
      ...createInitialState("restaurant"),
      cash: -500,
      cashShortageDays: 3,
      closedOn: 8,
    };

    const tips = getRecoveryAdvice(closed);

    expect(tips).toHaveLength(3);
    expect(tips.map((tip) => tip.id)).toEqual(["prepare-loan", "cut-fixed", "check-loss"]);
  });
});

describe("stage goals", () => {
  it("starts with the first goal and advances after the first day", () => {
    const initialGoals = getGoalProgress(createInitialState("restaurant"));
    expect(initialGoals).toHaveLength(7);
    expect(initialGoals[0]?.id).toBe("first-sale");
    expect(initialGoals[0]?.completed).toBe(false);
    expect(initialGoals[0]?.percent).toBe(0);
    expect(initialGoals[1]?.id).toBe("revenue-early");
    expect(initialGoals[1]?.target).toBe(1_800);
    expect(initialGoals[2]?.id).toBe("reviews-8");

    const next = runBusinessDay(createInitialState("restaurant"));
    const nextGoals = getGoalProgress(next);
    expect(nextGoals[0]?.completed).toBe(true);
    expect(nextGoals[0]?.percent).toBe(100);
    expect(nextGoals[1]?.completed).toBe(false);
    expect(nextGoals[1]?.percent).toBeGreaterThan(0);
  });

  it("keeps starting cash runway fair across industries", () => {
    const coverages = BUSINESS_TYPES.map((type) => {
      const state = createInitialState(type.id);
      return state.cash / getEstimatedDailyFixedCost(state);
    });

    expect(Math.min(...coverages)).toBeGreaterThanOrEqual(35);
    expect(Math.max(...coverages)).toBeLessThanOrEqual(45);
    expect(Math.max(...coverages) - Math.min(...coverages)).toBeLessThanOrEqual(8);
  });

  it("paces early goals similarly across industries with active restocking", () => {
    const results = BUSINESS_TYPES.map((type) => {
      let state = createInitialState(type.id);
      const completedOn: Record<string, number | null> = {
        "first-sale": null,
        "revenue-early": null,
        "reviews-8": null,
      };
      for (let dayIndex = 0; dayIndex < 12 && state.closedOn === null; dayIndex += 1) {
        for (const ingredient of INGREDIENTS) {
          const current = state.ingredients.find((item) => item.id === ingredient.id)?.quantity ?? 0;
          if (current < 70) {
            state = buyIngredient(state, ingredient.id, 70 - current).state;
          }
        }
        state = runBusinessDay(state);
        for (const goal of getGoalProgress(state)) {
          if (goal.id in completedOn && completedOn[goal.id] === null && goal.completed) {
            completedOn[goal.id] = state.day - 1;
          }
        }
      }
      return { type: type.id, goals: getGoalProgress(state), completedOn };
    });

    const revenueTargets = results.map((result) => result.goals[1]?.target ?? 0);
    expect(Math.min(...revenueTargets)).toBeGreaterThanOrEqual(1_500);
    expect(Math.max(...revenueTargets)).toBeLessThanOrEqual(3_000);

    const revenueDays = results.map((result) => result.completedOn["revenue-early"] ?? 99);
    const reviewDays = results.map((result) => result.completedOn["reviews-8"] ?? 99);
    expect(Math.max(...revenueDays)).toBeLessThanOrEqual(6);
    expect(Math.max(...revenueDays) - Math.min(...revenueDays)).toBeLessThanOrEqual(2);
    expect(Math.max(...reviewDays) - Math.min(...reviewDays)).toBe(0);
  });

  it("marks all goals complete when the business reaches every milestone", () => {
    const base = createInitialState("restaurant");
    const state: BusinessState = {
      ...base,
      day: 20,
      totalRevenue: 5_000,
      brandReviewCount: 12,
      secondBranch: createInitialState("restaurant"),
      headquarters: { established: true, logisticsLevel: 0 },
      franchise: { ...base.franchise, established: true },
      acquisition: {
        ...base.acquisition,
        subsidiaries: [
          {
            id: "cafe-chain",
            name: "모닝빈 카페",
            businessType: "cafe",
            acquiredOn: 18,
            purchasePrice: 6_000,
            lastProfit: 150,
            totalProfit: 150,
          },
        ],
      },
    };

    const goals = getGoalProgress(state);

    expect(goals.every((goal) => goal.completed)).toBe(true);
    expect(goals.every((goal) => goal.percent === 100)).toBe(true);
  });
});

describe("first-play guidance", () => {
  it("marks stock and pricing ready at the start and flags shortages", () => {
    const initial = createInitialState("restaurant");
    const ready = getDailyChecklist(initial);
    expect(ready.map((item) => item.id)).toEqual(["stock", "pricing"]);
    expect(ready.every((item) => item.done)).toBe(true);
    expect(ready[0]?.targetId).toBe("ingredientList");
    expect(ready[1]?.targetId).toBe("menuList");

    const shortStock: BusinessState = {
      ...initial,
      ingredients: initial.ingredients.map((item) =>
        item.id === "pork" ? { ...item, quantity: 0 } : item,
      ),
    };
    const shortage = getDailyChecklist(shortStock);
    expect(shortage[0]?.done).toBe(false);
    expect(shortage[0]?.detail).toContain("2개");
    expect(shortage[1]?.done).toBe(true);

    const baseMenu = initial.menus[0];
    if (!baseMenu) throw new Error("기본 메뉴가 없습니다.");
    const expensiveMenu = {
      ...baseMenu,
      recipe: [...baseMenu.recipe, { ingredientId: "pork" as const, quantity: 2 }],
    };
    let priced: BusinessState = {
      ...initial,
      menus: [expensiveMenu, ...initial.menus.slice(1)],
    };
    priced = setMenuPrice(priced, expensiveMenu.id, 6);
    const badPrice = getDailyChecklist(priced);
    expect(badPrice[0]?.done).toBe(true);
    expect(badPrice[1]?.done).toBe(false);
    expect(badPrice[1]?.detail).toContain("1개");
  });

  it("locks expansion panels until their prerequisite goals or buildings exist", () => {
    const initial = createInitialState("restaurant");
    const locked = getExpansionAccess(initial);
    expect(locked.branch.unlocked).toBe(false);
    expect(locked.branch.requirement).toContain("고객 리뷰 8개 모으기");
    expect(locked.hq.unlocked).toBe(false);
    expect(locked.franchise.unlocked).toBe(false);
    expect(locked.acquisition.unlocked).toBe(false);
    expect(locked.region.unlocked).toBe(false);

    const reviewed: BusinessState = { ...initial, brandReviewCount: 8 };
    const afterReviews = getExpansionAccess(reviewed);
    expect(afterReviews.branch.unlocked).toBe(true);
    expect(afterReviews.hq.unlocked).toBe(false);

    const withBranch: BusinessState = {
      ...reviewed,
      secondBranch: createInitialState("restaurant"),
    };
    expect(getExpansionAccess(withBranch).hq.unlocked).toBe(true);
    expect(getExpansionAccess(withBranch).franchise.unlocked).toBe(false);

    const withHq: BusinessState = {
      ...withBranch,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const opened = getExpansionAccess(withHq);
    expect(opened.franchise.unlocked).toBe(true);
    expect(opened.acquisition.unlocked).toBe(true);
    expect(opened.region.unlocked).toBe(true);
  });
});

describe("repeat click reduction", () => {
  it("recommends supplier orders for expected usage and places them all at once", () => {
    const base = createInitialState("restaurant");
    const empty: BusinessState = {
      ...base,
      ingredients: base.ingredients.map((item) => ({ ...item, quantity: 0 })),
      ingredientBatches: [],
    };
    const recommended = getRecommendedOrders(empty);
    expect(recommended.length).toBeGreaterThanOrEqual(2);
    expect(recommended.some((item) => item.ingredientId === "pork")).toBe(true);
    expect(recommended.every((item) => item.quantity > 0 && item.estimatedCost > 0)).toBe(true);

    const placed = placeRecommendedOrders(empty);
    expect(placed.skipped).toEqual([]);
    expect(placed.orders).toHaveLength(recommended.length);
    expect(placed.totalCost).toBeGreaterThan(0);
    expect(placed.state.cash).toBe(empty.cash - placed.totalCost);
    expect(placed.state.supplierOrders.filter((order) => order.status === "pending")).toHaveLength(
      recommended.length,
    );

    expect(getRecommendedOrders(placed.state)).toHaveLength(0);
    const again = placeRecommendedOrders(placed.state);
    expect(again.orders).toHaveLength(0);
    expect(again.state).toBe(placed.state);

    const broke = placeRecommendedOrders({ ...empty, cash: 0 });
    expect(broke.orders).toHaveLength(0);
    expect(broke.state.cash).toBe(0);
    expect(broke.reason).toContain("현금");
  });

  it("captures yesterday's settings after a day and restores them in one call", () => {
    let state = createInitialState("restaurant");
    const menu = state.menus[0];
    if (!menu) throw new Error("기본 메뉴가 없습니다.");
    state = setMenuPrice(state, menu.id, 16);
    state = setExpiryResponse(state, { discountExpiring: true });
    state = setAutoOrderRule(state, "pork", { enabled: true, reorderPoint: 40, orderQuantity: 30 });
    expect(state.yesterdaySettings).toBeNull();
    expect(restoreYesterdaySettings(state).restored).toBe(false);

    state = runBusinessDay(state);
    expect(state.yesterdaySettings?.day).toBe(1);
    expect(state.yesterdaySettings?.menuPrices[menu.id]).toBe(16);

    state = setMenuPrice(state, menu.id, 14);
    state = setExpiryResponse(state, { discountExpiring: false, emergencyMenuAdjust: true });
    state = setAutoOrderRule(state, "pork", { enabled: false, reorderPoint: 10, orderQuantity: 20 });
    const restored = restoreYesterdaySettings(state);
    expect(restored.restored).toBe(true);
    expect(restored.changed).toBe(true);
    expect(restored.state.menus.find((item) => item.id === menu.id)?.price).toBe(16);
    expect(restored.state.discountExpiring).toBe(true);
    expect(restored.state.emergencyMenuAdjust).toBe(false);
    expect(restored.state.autoOrderRules.find((rule) => rule.ingredientId === "pork")).toMatchObject({
      enabled: true,
      reorderPoint: 40,
      orderQuantity: 30,
    });
    expect(restoreYesterdaySettings(restored.state).changed).toBe(false);
  });

  it("keeps separate yesterday settings for the second branch", () => {
    const opened = openSecondBranch(createInitialState("restaurant"), "university");
    expect(opened.opened).toBe(true);
    const state = runBusinessDay(opened.state);
    expect(state.yesterdaySettings?.day).toBe(1);
    expect(state.secondBranch?.yesterdaySettings?.day).toBe(1);

    const branch = state.secondBranch;
    if (!branch) throw new Error("2호점이 없습니다.");
    const branchMenu = branch.menus[0];
    if (!branchMenu) throw new Error("2호점 메뉴가 없습니다.");
    const changed = setMenuPrice(branch, branchMenu.id, branchMenu.price + 1);
    const restored = restoreYesterdaySettings(changed);
    expect(restored.restored).toBe(true);
    expect(restored.state.menus.find((item) => item.id === branchMenu.id)?.price).toBe(branchMenu.price);
  });

  it("applies automatic order presets and detects the active preset", () => {
    const initial = createInitialState("restaurant");
    expect(getActiveAutoOrderPreset(initial)).toBeNull();

    let state = initial;
    for (const preset of AUTO_ORDER_PRESETS) {
      const result = applyAutoOrderPreset(state, preset.id);
      expect(result.applied).toBe(true);
      state = result.state;
      expect(getActiveAutoOrderPreset(state)).toBe(preset.id);
      expect(getActiveAutoOrderPreset(runBusinessDay(state))).toBe(preset.id);
      expect(state.autoOrderRules.some((rule) => rule.enabled)).toBe(true);
      for (const rule of state.autoOrderRules) {
        const definition = INGREDIENTS.find((item) => item.id === rule.ingredientId);
        if (!definition) throw new Error("재료 정의가 없습니다.");
        expect(rule.reorderPoint).toBeGreaterThanOrEqual(0);
        expect(rule.reorderPoint).toBeLessThanOrEqual(definition.capacity);
        expect(rule.orderQuantity).toBeGreaterThanOrEqual(1);
        expect(rule.orderQuantity).toBeLessThanOrEqual(definition.capacity);
      }
    }

    const frugal = applyAutoOrderPreset(initial, "frugal").state;
    const generous = applyAutoOrderPreset(initial, "generous").state;
    for (const definition of INGREDIENTS) {
      const cheap = frugal.autoOrderRules.find((rule) => rule.ingredientId === definition.id);
      const plenty = generous.autoOrderRules.find((rule) => rule.ingredientId === definition.id);
      expect(plenty?.reorderPoint ?? 0).toBeGreaterThanOrEqual(cheap?.reorderPoint ?? 0);
    }
    expect(applyAutoOrderPreset(initial, "unknown" as never).applied).toBe(false);
  });
});
