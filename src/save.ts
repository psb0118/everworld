import {
  BUSINESS_TYPES,
  DISTRICTS,
  INGREDIENTS,
  MARKET_REGIONS,
  SUPPLIERS,
  type BusinessState,
} from "./simulation";

export const SAVE_STORAGE_KEY = "everworld-business-save";
export const SAVE_VERSION = 3;

export interface SaveEnvelope {
  version: number;
  savedAt: string;
  state: BusinessState;
}

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SaveMigration = (data: Record<string, unknown>) => Record<string, unknown>;

export type SaveLoadResult =
  | { ok: true; state: BusinessState; savedAt: string }
  | { ok: false; reason: "empty" | "invalid" | "newer-version" | "unreadable"; message: string };

export type SaveWriteResult =
  | { ok: true; savedAt: string }
  | { ok: false; message: string };

function addCashRiskFields(state: unknown): unknown {
  if (!isRecord(state)) return state;
  const next: Record<string, unknown> = {
    ...state,
    cashShortageDays:
      typeof state.cashShortageDays === "number" &&
      Number.isInteger(state.cashShortageDays) &&
      state.cashShortageDays >= 0
        ? state.cashShortageDays
        : 0,
    closedOn:
      state.closedOn === null ||
      (typeof state.closedOn === "number" &&
        Number.isInteger(state.closedOn) &&
        state.closedOn >= 1)
        ? state.closedOn
        : null,
  };
  if (isRecord(state.secondBranch)) next.secondBranch = addCashRiskFields(state.secondBranch);
  return next;
}

function addYesterdaySettings(state: unknown): unknown {
  if (!isRecord(state)) return state;
  const next: Record<string, unknown> = {
    ...state,
    yesterdaySettings: state.yesterdaySettings ?? null,
  };
  if (isRecord(state.secondBranch)) next.secondBranch = addYesterdaySettings(state.secondBranch);
  return next;
}

const SAVE_MIGRATIONS: Readonly<Record<number, SaveMigration>> = {
  1: (data) => ({ ...data, version: 2, state: addCashRiskFields(data.state) }),
  2: (data) => ({ ...data, version: 3, state: addYesterdaySettings(data.state) }),
};

const businessTypeIds = new Set<string>(BUSINESS_TYPES.map((item) => item.id));
const districtIds = new Set<string>(DISTRICTS.map((item) => item.id));
const ingredientIds = new Set<string>(INGREDIENTS.map((item) => item.id));
const supplierIds = new Set<string>(SUPPLIERS.map((item) => item.id));
const regionIds = new Set<string>(MARKET_REGIONS.map((item) => item.id));
const staffRoles = new Set<string>(["service", "kitchen"]);
const macroPhases = new Set<string>(["expansion", "stable", "slowdown", "recession"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isRecipeRequirement(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.ingredientId === "string" &&
    ingredientIds.has(value.ingredientId) &&
    isFiniteNumber(value.quantity) &&
    value.quantity > 0
  );
}

function isMenuItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.description) &&
    isFiniteNumber(value.price) &&
    isFiniteNumber(value.popularity) &&
    isFiniteNumber(value.cookMinutes) &&
    Array.isArray(value.recipe) &&
    value.recipe.every(isRecipeRequirement)
  );
}

function isEmployee(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    typeof value.role === "string" &&
    staffRoles.has(value.role) &&
    isFiniteNumber(value.skill) &&
    isFiniteNumber(value.dailyWage) &&
    isFiniteNumber(value.satisfaction)
  );
}

function isIngredientStock(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    ingredientIds.has(value.id) &&
    isFiniteNumber(value.quantity) &&
    value.quantity >= 0
  );
}

function isIngredientBatch(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    typeof value.ingredientId === "string" &&
    ingredientIds.has(value.ingredientId) &&
    isFiniteNumber(value.quantity) &&
    value.quantity > 0 &&
    isFiniteNumber(value.purchasedOn) &&
    isFiniteNumber(value.expiresOn)
  );
}

function isSupplierState(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.supplierId === "string" &&
    supplierIds.has(value.supplierId) &&
    isFiniteNumber(value.unitPrice) &&
    isFiniteNumber(value.priceMultiplier) &&
    isFiniteNumber(value.reliability)
  );
}

function isSupplierOrder(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    typeof value.supplierId === "string" &&
    supplierIds.has(value.supplierId) &&
    typeof value.ingredientId === "string" &&
    ingredientIds.has(value.ingredientId) &&
    isFiniteNumber(value.quantity) &&
    value.quantity > 0 &&
    isFiniteNumber(value.unitPrice) &&
    value.unitPrice >= 0 &&
    isFiniteNumber(value.totalCost) &&
    value.totalCost >= 0 &&
    isFiniteNumber(value.orderedOn) &&
    isFiniteNumber(value.baseArrivesOn) &&
    isFiniteNumber(value.delayDays) &&
    isFiniteNumber(value.arrivesOn) &&
    (value.status === "pending" || value.status === "delivered")
  );
}

function isAutoOrderRule(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.ingredientId === "string" &&
    ingredientIds.has(value.ingredientId) &&
    typeof value.enabled === "boolean" &&
    isFiniteNumber(value.reorderPoint) &&
    isFiniteNumber(value.orderQuantity)
  );
}

function isManager(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.name) &&
    isFiniteNumber(value.dailyWage) &&
    isFiniteNumber(value.hiredOn)
  );
}

function isStoreSettingsSnapshot(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFiniteNumber(value.day) &&
    typeof value.discountExpiring === "boolean" &&
    typeof value.emergencyMenuAdjust === "boolean" &&
    isRecord(value.menuPrices) &&
    Object.values(value.menuPrices).every(isFiniteNumber) &&
    Array.isArray(value.autoOrderRules) &&
    value.autoOrderRules.every(isAutoOrderRule)
  );
}

function isHeadquarters(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.established === "boolean" &&
    isFiniteNumber(value.logisticsLevel)
  );
}

function isFranchise(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.established === "boolean" &&
    isFiniteNumber(value.royaltyRate) &&
    isFiniteNumber(value.totalRoyalties) &&
    isFiniteNumber(value.totalFees) &&
    isFiniteNumber(value.totalRecruitingCosts) &&
    Array.isArray(value.franchisees) &&
    value.franchisees.every(
      (item) =>
        isRecord(item) &&
        isString(item.id) &&
        isString(item.name) &&
        typeof item.districtId === "string" &&
        districtIds.has(item.districtId) &&
        isFiniteNumber(item.joinedOn) &&
        isFiniteNumber(item.satisfaction) &&
        isFiniteNumber(item.totalRoyalties) &&
        isFiniteNumber(item.lastRoyalty),
    )
  );
}

function isFinance(value: unknown): boolean {
  return (
    isRecord(value) &&
    (value.loan === null ||
      (isRecord(value.loan) &&
        isFiniteNumber(value.loan.principal) &&
        isFiniteNumber(value.loan.dailyInterestRate) &&
        isFiniteNumber(value.loan.borrowedOn))) &&
    typeof value.autoRepay === "boolean" &&
    isFiniteNumber(value.totalBorrowed) &&
    isFiniteNumber(value.totalRepaid) &&
    isFiniteNumber(value.totalInterestPaid) &&
    isFiniteNumber(value.totalTaxPaid)
  );
}

function isAcquisition(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFiniteNumber(value.totalInvested) &&
    isFiniteNumber(value.totalSubsidiaryProfit) &&
    Array.isArray(value.subsidiaries) &&
    value.subsidiaries.every(
      (item) =>
        isRecord(item) &&
        isString(item.id) &&
        isString(item.name) &&
        typeof item.businessType === "string" &&
        businessTypeIds.has(item.businessType) &&
        isFiniteNumber(item.acquiredOn) &&
        isFiniteNumber(item.purchasePrice) &&
        isFiniteNumber(item.lastProfit) &&
        isFiniteNumber(item.totalProfit),
    )
  );
}

function isMacro(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFiniteNumber(value.gdpGrowth) &&
    isFiniteNumber(value.inflationRate) &&
    isFiniteNumber(value.interestRate) &&
    isFiniteNumber(value.consumerConfidence) &&
    isFiniteNumber(value.unemploymentRate) &&
    typeof value.phase === "string" &&
    macroPhases.has(value.phase)
  );
}

function isMarketExpansion(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFiniteNumber(value.totalInvested) &&
    isFiniteNumber(value.totalRegionalProfit) &&
    Array.isArray(value.regions) &&
    value.regions.every(
      (item) =>
        isRecord(item) &&
        typeof item.regionId === "string" &&
        regionIds.has(item.regionId) &&
        typeof item.entered === "boolean" &&
        (item.enteredOn === null || isFiniteNumber(item.enteredOn)) &&
        isFiniteNumber(item.lastRevenue) &&
        isFiniteNumber(item.lastProfit) &&
        isFiniteNumber(item.totalRevenue) &&
        isFiniteNumber(item.totalProfit),
    )
  );
}

const dailyReportNumberFields = [
  "day",
  "customersWanted",
  "customersServed",
  "revenue",
  "ingredientCost",
  "wages",
  "rent",
  "utilities",
  "tax",
  "interestExpense",
  "operatingCashFlow",
  "loanRepayment",
  "netCashFlow",
  "netProfit",
  "cashAfter",
  "reputationAfter",
  "brandReviewCount",
  "brandAverageRating",
  "hygieneAfter",
  "serviceScore",
  "waitMinutes",
  "reviewRating",
  "expiredCost",
  "discountAmount",
  "adjustedSales",
  "kitchenMinutesUsed",
  "kitchenMinutesCapacity",
  "royaltyIncome",
  "subsidiaryIncome",
  "regionalIncome",
] as const;

const dailyReportArrayFields = [
  "managerActions",
  "reviews",
  "ingredientStocksAfter",
  "expiredIngredients",
  "deliveredOrders",
  "autoOrders",
  "menuSales",
  "branchResults",
  "franchiseResults",
  "subsidiaryResults",
  "regionalResults",
] as const;

function isDailyReport(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !isString(value.storeGrade) ||
    typeof value.kitchenLimited !== "boolean" ||
    !dailyReportNumberFields.every((field) => isFiniteNumber(value[field])) ||
    !dailyReportArrayFields.every((field) => Array.isArray(value[field]))
  ) {
    return false;
  }
  return (
    (value.managerActions as unknown[]).every(isString) &&
    (value.reviews as unknown[]).every(
      (review) =>
        isRecord(review) &&
        isString(review.author) &&
        isFiniteNumber(review.rating) &&
        isString(review.comment),
    ) &&
    (value.ingredientStocksAfter as unknown[]).every(isIngredientStock) &&
    (value.expiredIngredients as unknown[]).every(isIngredientStock) &&
    (value.deliveredOrders as unknown[]).every((delivery) => isRecord(delivery)) &&
    (value.autoOrders as unknown[]).every((order) => isRecord(order)) &&
    (value.menuSales as unknown[]).every(
      (sale) => isRecord(sale) && isString(sale.menuName) && isFiniteNumber(sale.sold),
    ) &&
    (value.branchResults as unknown[]).every(
      (branch) =>
        isRecord(branch) &&
        isString(branch.branchName) &&
        isString(branch.districtName) &&
        isFiniteNumber(branch.netProfit) &&
        isFiniteNumber(branch.revenue) &&
        isFiniteNumber(branch.customersServed),
    ) &&
    (value.franchiseResults as unknown[]).every(
      (result) => isRecord(result) && typeof result.left === "boolean",
    ) &&
    (value.subsidiaryResults as unknown[]).every(
      (result) => isRecord(result) && isString(result.name) && isFiniteNumber(result.profit),
    ) &&
    (value.regionalResults as unknown[]).every(
      (result) =>
        isRecord(result) &&
        isString(result.name) &&
        isString(result.country) &&
        isFiniteNumber(result.profit),
    )
  );
}

function isBusinessState(value: unknown, depth = 0): value is BusinessState {
  if (!isRecord(value) || depth > 1) return false;
  const secondBranch = value.secondBranch;
  return (
    isString(value.businessName) &&
    typeof value.businessType === "string" &&
    businessTypeIds.has(value.businessType) &&
    isFiniteNumber(value.day) &&
    Number.isInteger(value.day) &&
    value.day >= 1 &&
    isFiniteNumber(value.cash) &&
    isFiniteNumber(value.cashShortageDays) &&
    Number.isInteger(value.cashShortageDays) &&
    value.cashShortageDays >= 0 &&
    (value.closedOn === null ||
      (isFiniteNumber(value.closedOn) &&
        Number.isInteger(value.closedOn) &&
        value.closedOn >= 1)) &&
    isFiniteNumber(value.totalRevenue) &&
    isFiniteNumber(value.totalNetProfit) &&
    isFiniteNumber(value.reputation) &&
    isFiniteNumber(value.brandReviewCount) &&
    isFiniteNumber(value.brandRatingTotal) &&
    isFiniteNumber(value.hygiene) &&
    typeof value.districtId === "string" &&
    districtIds.has(value.districtId) &&
    isFiniteNumber(value.staff) &&
    Array.isArray(value.employees) &&
    value.employees.every(isEmployee) &&
    isHeadquarters(value.headquarters) &&
    isFranchise(value.franchise) &&
    isFinance(value.finance) &&
    isAcquisition(value.acquisition) &&
    isMacro(value.macro) &&
    isMarketExpansion(value.marketExpansion) &&
    (value.manager === null || isManager(value.manager)) &&
    typeof value.autoManage === "boolean" &&
    isFiniteNumber(value.competitorPrice) &&
    isFiniteNumber(value.economyIndex) &&
    Array.isArray(value.ingredients) &&
    value.ingredients.every(isIngredientStock) &&
    Array.isArray(value.ingredientBatches) &&
    value.ingredientBatches.every(isIngredientBatch) &&
    Array.isArray(value.supplierOrders) &&
    value.supplierOrders.every(isSupplierOrder) &&
    Array.isArray(value.autoOrderRules) &&
    value.autoOrderRules.every(isAutoOrderRule) &&
    Array.isArray(value.suppliers) &&
    value.suppliers.every(isSupplierState) &&
    isFiniteNumber(value.kitchenLevel) &&
    isFiniteNumber(value.seatLevel) &&
    isFiniteNumber(value.interiorLevel) &&
    typeof value.discountExpiring === "boolean" &&
    typeof value.emergencyMenuAdjust === "boolean" &&
    Array.isArray(value.menus) &&
    value.menus.every(isMenuItem) &&
    Array.isArray(value.history) &&
    value.history.every(isDailyReport) &&
    (value.yesterdaySettings === null || isStoreSettingsSnapshot(value.yesterdaySettings)) &&
    (secondBranch === null || isBusinessState(secondBranch, depth + 1))
  );
}

export function createSaveEnvelope(
  state: BusinessState,
  savedAt: string = new Date().toISOString(),
): SaveEnvelope {
  return { version: SAVE_VERSION, savedAt, state };
}

export function serializeSave(
  state: BusinessState,
  savedAt: string = new Date().toISOString(),
): string {
  return JSON.stringify(createSaveEnvelope(state, savedAt));
}

export function migrateSaveData(
  raw: Record<string, unknown>,
  targetVersion: number = SAVE_VERSION,
  migrations: Readonly<Record<number, SaveMigration>> = SAVE_MIGRATIONS,
): Record<string, unknown> | null {
  const version = raw.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) return null;
  if (!Number.isInteger(targetVersion) || version > targetVersion) return null;
  let data = raw;
  let currentVersion = version;
  while (currentVersion < targetVersion) {
    const migration = migrations[currentVersion];
    if (!migration) return null;
    const next = migration(data);
    if (!isRecord(next)) return null;
    const nextVersion = next.version;
    if (
      typeof nextVersion !== "number" ||
      !Number.isInteger(nextVersion) ||
      nextVersion <= currentVersion ||
      nextVersion > targetVersion
    ) {
      return null;
    }
    data = next;
    currentVersion = nextVersion;
  }
  return data;
}

export function parseSave(raw: string | null): SaveLoadResult {
  if (raw === null || raw.trim() === "") {
    return { ok: false, reason: "empty", message: "저장된 게임이 없어요." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "invalid", message: "저장 데이터가 손상됐어요." };
  }
  if (!isRecord(parsed)) {
    return { ok: false, reason: "invalid", message: "저장 데이터 형식이 올바르지 않아요." };
  }
  const version = parsed.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { ok: false, reason: "invalid", message: "저장 데이터 버전이 올바르지 않아요." };
  }
  if (version > SAVE_VERSION) {
    return {
      ok: false,
      reason: "newer-version",
      message: "더 새로운 버전에서 만든 저장 데이터라 불러올 수 없어요.",
    };
  }
  const migrated = migrateSaveData(parsed);
  if (!migrated) {
    return { ok: false, reason: "invalid", message: "저장 데이터를 현재 버전으로 바꿀 수 없어요." };
  }
  if (!isString(migrated.savedAt) || !isBusinessState(migrated.state)) {
    return { ok: false, reason: "invalid", message: "저장 데이터 내용이 올바르지 않아요." };
  }
  return { ok: true, state: migrated.state, savedAt: migrated.savedAt };
}

export function loadSave(storage: SaveStorage): SaveLoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(SAVE_STORAGE_KEY);
  } catch {
    return { ok: false, reason: "unreadable", message: "브라우저 저장소를 읽을 수 없어요." };
  }
  return parseSave(raw);
}

export function writeSave(
  storage: SaveStorage,
  state: BusinessState,
  savedAt: string = new Date().toISOString(),
): SaveWriteResult {
  if (!isBusinessState(state)) {
    return { ok: false, message: "저장할 수 없는 게임 상태예요." };
  }
  try {
    storage.setItem(SAVE_STORAGE_KEY, serializeSave(state, savedAt));
    return { ok: true, savedAt };
  } catch {
    return { ok: false, message: "브라우저 저장소에 저장하지 못했어요." };
  }
}

export function clearSave(storage: SaveStorage): boolean {
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
