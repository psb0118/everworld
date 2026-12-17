export interface DailyReport {
  day: number;
  customersWanted: number;
  customersServed: number;
  revenue: number;
  ingredientCost: number;
  wages: number;
  rent: number;
  utilities: number;
  tax: number;
  netProfit: number;
  cashAfter: number;
  reputationAfter: number;
  inventoryAfter: number;
}

export interface BusinessState {
  businessName: string;
  day: number;
  cash: number;
  reputation: number;
  menuPrice: number;
  staff: number;
  inventory: number;
  competitorPrice: number;
  economyIndex: number;
  history: DailyReport[];
}

export interface PurchaseResult {
  state: BusinessState;
  purchased: number;
  cost: number;
}

export const ECONOMY = {
  startingCash: 18_000,
  startingInventory: 70,
  startingStaff: 2,
  startingPrice: 14,
  startingReputation: 50,
  baseCustomers: 58,
  customersPerStaff: 30,
  ingredientCostPerCustomer: 4.1,
  wagePerStaff: 115,
  dailyRent: 180,
  dailyUtilities: 55,
  stockCapacity: 250,
  stockPurchaseQuantity: 40,
  minimumPrice: 6,
  maximumPrice: 30,
  hiringCost: 250,
  taxRate: 0.08,
} as const;

// 금액 단위는 천 원이다. 예: 18,000은 1,800만 원.
export function createInitialState(): BusinessState {
  return {
    businessName: "에버월드 식당",
    day: 1,
    cash: ECONOMY.startingCash,
    reputation: ECONOMY.startingReputation,
    menuPrice: ECONOMY.startingPrice,
    staff: ECONOMY.startingStaff,
    inventory: ECONOMY.startingInventory,
    competitorPrice: 14,
    economyIndex: 1,
    history: [],
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function estimateCustomerDemand(state: BusinessState): number {
  const priceRatio = state.competitorPrice / Math.max(ECONOMY.minimumPrice, state.menuPrice);
  const reputationFactor = 0.65 + state.reputation / 125;
  return Math.max(
    0,
    Math.round(ECONOMY.baseCustomers * Math.pow(priceRatio, 1.15) * reputationFactor * state.economyIndex),
  );
}

export function setMenuPrice(state: BusinessState, price: number): BusinessState {
  return { ...state, menuPrice: clamp(price, ECONOMY.minimumPrice, ECONOMY.maximumPrice) };
}

export function changeStaff(state: BusinessState, delta: number): BusinessState {
  const nextStaff = clamp(state.staff + Math.trunc(delta), 1, 8);
  const hires = Math.max(0, nextStaff - state.staff);
  const hiringBill = hires * ECONOMY.hiringCost;
  if (hiringBill > state.cash) return state;
  return { ...state, staff: nextStaff, cash: state.cash - hiringBill };
}

export function buyStock(state: BusinessState, quantity = ECONOMY.stockPurchaseQuantity): PurchaseResult {
  const availableSpace = Math.max(0, ECONOMY.stockCapacity - state.inventory);
  const purchased = Math.min(availableSpace, Math.max(0, Math.floor(quantity)));
  const cost = purchased * ECONOMY.ingredientCostPerCustomer;
  if (purchased === 0 || cost > state.cash) return { state, purchased: 0, cost: 0 };
  return {
    state: { ...state, inventory: state.inventory + purchased, cash: state.cash - cost },
    purchased,
    cost,
  };
}

export function runBusinessDay(state: BusinessState): BusinessState {
  const customersWanted = estimateCustomerDemand(state);
  const serviceCapacity = state.staff * ECONOMY.customersPerStaff;
  const customersServed = Math.min(customersWanted, serviceCapacity, Math.floor(state.inventory));

  const revenue = customersServed * state.menuPrice;
  const ingredientCost = customersServed * ECONOMY.ingredientCostPerCustomer;
  const wages = state.staff * ECONOMY.wagePerStaff;
  const rent = ECONOMY.dailyRent;
  const utilities = ECONOMY.dailyUtilities;
  const operatingProfit = revenue - ingredientCost - wages - rent - utilities;
  const tax = Math.max(0, operatingProfit * ECONOMY.taxRate);
  const netProfit = operatingProfit - tax;
  const inventoryAfter = state.inventory - customersServed;
  const serviceRatio = customersWanted === 0 ? 1 : customersServed / customersWanted;

  let reputationAfter = state.reputation;
  if (serviceRatio >= 0.95 && state.menuPrice <= state.competitorPrice * 1.1) {
    reputationAfter += 0.8;
  } else if (serviceRatio < 0.8) {
    reputationAfter -= 1.8;
  } else if (state.menuPrice > state.competitorPrice * 1.25) {
    reputationAfter -= 0.7;
  }
  reputationAfter = clamp(reputationAfter, 0, 100);

  const day = state.day + 1;
  const competitorPrice = clamp(14 + Math.sin(day * 0.22) * 0.8, 12, 16);
  const economyIndex = clamp(1 + Math.sin(day * 0.31) * 0.06, 0.9, 1.1);
  const report: DailyReport = {
    day: state.day,
    customersWanted,
    customersServed,
    revenue,
    ingredientCost,
    wages,
    rent,
    utilities,
    tax,
    netProfit,
    cashAfter: state.cash + netProfit,
    reputationAfter,
    inventoryAfter,
  };

  return {
    ...state,
    day,
    cash: state.cash + netProfit,
    reputation: reputationAfter,
    inventory: inventoryAfter,
    competitorPrice,
    economyIndex,
    history: [report, ...state.history].slice(0, 14),
  };
}
