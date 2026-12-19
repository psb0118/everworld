import { describe, expect, it } from "vitest";
import {
  BANKRUPTCY_POLICY,
  BUSINESS_TYPES,
  INGREDIENTS,
  buyIngredient,
  createInitialState,
  getDailyChecklist,
  getEstimatedDailyFixedCost,
  getExpansionAccess,
  getFinancialHealth,
  getGoalProgress,
  getRecoveryAdvice,
  runBusinessDay,
  setAutoOrderRule,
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
