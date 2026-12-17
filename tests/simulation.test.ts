import { describe, expect, it } from "vitest";
import {
  buyStock,
  changeStaff,
  createInitialState,
  ECONOMY,
  runBusinessDay,
  setMenuPrice,
} from "../src/simulation";

describe("restaurant business simulation", () => {
  it("starts with a viable, bounded business state", () => {
    const state = createInitialState();
    expect(state.cash).toBe(ECONOMY.startingCash);
    expect(state.staff).toBe(2);
    expect(state.inventory).toBeGreaterThan(0);
    expect(state.inventory).toBeLessThanOrEqual(ECONOMY.stockCapacity);
  });

  it("serves no more customers than staff capacity or inventory", () => {
    const state = { ...createInitialState(), staff: 1, inventory: 3, menuPrice: 10 };
    const next = runBusinessDay(state);
    expect(next.history[0].customersServed).toBeLessThanOrEqual(3);
    expect(next.inventory).toBe(0);
    expect(next.inventory).toBeGreaterThanOrEqual(0);
  });

  it("records a complete daily profit and loss result", () => {
    const next = runBusinessDay(createInitialState());
    const report = next.history[0];
    expect(report.revenue).toBeGreaterThanOrEqual(0);
    expect(report.netProfit).toBe(
      report.revenue - report.ingredientCost - report.wages - report.rent - report.utilities - report.tax,
    );
    expect(next.cash).toBe(18_000 + report.netProfit);
  });

  it("does not allow prices outside the configured range", () => {
    const state = createInitialState();
    expect(setMenuPrice(state, -100).menuPrice).toBe(ECONOMY.minimumPrice);
    expect(setMenuPrice(state, 999).menuPrice).toBe(ECONOMY.maximumPrice);
  });

  it("buys stock without exceeding storage or available cash", () => {
    const state = { ...createInitialState(), inventory: 240 };
    const result = buyStock(state, 40);
    expect(result.purchased).toBe(10);
    expect(result.state.inventory).toBe(ECONOMY.stockCapacity);
    expect(result.state.cash).toBeLessThan(state.cash);
  });

  it("charges a hiring cost and respects the staff limit", () => {
    const state = createInitialState();
    const hired = changeStaff(state, 1);
    expect(hired.staff).toBe(3);
    expect(hired.cash).toBe(state.cash - ECONOMY.hiringCost);
    expect(changeStaff({ ...state, staff: 8 }, 1).staff).toBe(8);
  });
});
