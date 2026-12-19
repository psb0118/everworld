import { describe, expect, it } from "vitest";
import {
  ACQUISITION_TARGETS,
  AUTO_ORDER_PRESETS,
  BUSINESS_TYPES,
  DISTRICTS,
  INDUSTRY_MODULES,
  LOGISTICS_LEVELS,
  MARKET_REGIONS,
  createInitialState,
  getDailyChecklist,
  getEstimatedDailyFixedCost,
  getFinancialHealth,
  getGoalProgress,
  getIndustryModule,
  getRecoveryAdvice,
  setAutoOrderRule,
  setMenuPrice,
  takeLoan,
  type BusinessState,
} from "../src/simulation";

const bannedWords = /(습니다|합니다|입니다|운영 모듈|프리셋)/;

function expectCleanCopy(value: string, singleSentence = true): void {
  expect(value.length).toBeGreaterThan(0);
  expect(value).not.toMatch(bannedWords);
  expect(value).not.toMatch(/\s{2,}|\n/);
  expect(value.endsWith("요.")).toBe(true);
  if (singleSentence) expect(value).not.toMatch(/[.!?]\s+\S/);
}

describe("player-facing copy rules", () => {
  it("keeps catalogue descriptions to one short sentence in 해요체", () => {
    const descriptions = [
      ...BUSINESS_TYPES.map((type) => type.description),
      ...LOGISTICS_LEVELS.map((level) => level.description),
      ...ACQUISITION_TARGETS.map((target) => target.description),
      ...MARKET_REGIONS.map((region) => region.description),
      ...DISTRICTS.map((district) => district.description),
      ...AUTO_ORDER_PRESETS.map((preset) => preset.description),
    ];

    for (const description of descriptions) expectCleanCopy(description);
  });

  it("uses plain operation names and drops duplicate module summaries", () => {
    for (const module of Object.values(INDUSTRY_MODULES)) {
      expect(module.operationName.endsWith(" 운영")).toBe(true);
      expect(module.operationName).not.toContain("모듈");
      expect("summary" in module).toBe(false);
      expectCleanCopy(module.introDescription);
      for (const comment of [
        ...module.reviewComments.positive,
        ...module.reviewComments.neutral,
        ...module.reviewComments.negative,
      ]) {
        expectCleanCopy(comment);
      }
    }
    expect("summary" in getIndustryModule("cafe")).toBe(false);
  });

  it("keeps goals, checklist, health, and recovery copy in 해요체", () => {
    const base = createInitialState("restaurant");
    const fixedCost = getEstimatedDailyFixedCost(base);

    for (const goal of getGoalProgress(base)) expectCleanCopy(goal.description);

    const shortStock: BusinessState = {
      ...base,
      ingredients: base.ingredients.map((item) => ({ ...item, quantity: 0 })),
    };
    const expensiveMenu = base.menus[0];
    if (!expensiveMenu) throw new Error("기본 메뉴가 없어요.");
    let lowMargin: BusinessState = {
      ...base,
      menus: [{ ...expensiveMenu, recipe: [...expensiveMenu.recipe, { ingredientId: "pork" as const, quantity: 2 }] }, ...base.menus.slice(1)],
    };
    lowMargin = setMenuPrice(lowMargin, expensiveMenu.id, 6);

    for (const item of [
      ...getDailyChecklist(base),
      ...getDailyChecklist(shortStock),
      ...getDailyChecklist(lowMargin),
    ]) {
      expectCleanCopy(item.detail);
    }

    const healthChecks = [
      getFinancialHealth(base),
      getFinancialHealth({ ...base, cash: fixedCost - 1 }),
      getFinancialHealth({ ...base, cash: fixedCost * 2 }),
      getFinancialHealth({ ...base, cash: -100, cashShortageDays: 2 }),
      getFinancialHealth({ ...base, cash: -100, cashShortageDays: 3, closedOn: 5 }),
    ];
    for (const health of healthChecks) expectCleanCopy(health.message, false);

    let crisis: BusinessState = {
      ...base,
      cash: -20,
      cashShortageDays: 1,
      hygiene: 30,
      manager: { name: "테스트 매니저", dailyWage: 200, hiredOn: 1 },
      ingredientBatches: [
        ...base.ingredientBatches,
        { id: "test-soon", ingredientId: "pork", quantity: 1, purchasedOn: 1, expiresOn: 1 },
      ],
    };
    crisis = setAutoOrderRule(crisis, "rice", { enabled: true });
    const loaned: BusinessState = {
      ...takeLoan(base, 1_000).state,
      cash: -20,
      cashShortageDays: 1,
    };
    let priced: BusinessState = { ...base, cash: fixedCost - 1 };
    for (const menu of base.menus) priced = setMenuPrice(priced, menu.id, 30);

    const tips = [
      ...getRecoveryAdvice(crisis),
      ...getRecoveryAdvice({ ...base, cash: -500, cashShortageDays: 3, closedOn: 8 }),
      ...getRecoveryAdvice(loaned),
      ...getRecoveryAdvice({ ...shortStock, cash: fixedCost - 1 }),
      ...getRecoveryAdvice(priced),
    ];
    expect(tips.length).toBeGreaterThan(0);
    for (const tip of tips) {
      expect(tip.title).not.toMatch(bannedWords);
      expectCleanCopy(tip.detail);
    }
  });
});
