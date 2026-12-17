import { describe, expect, it } from "vitest";
import {
  buyIngredient,
  canPrepareMenu,
  changeStaff,
  createInitialState,
  ECONOMY,
  estimateCustomerDemand,
  getMenuCost,
  INGREDIENTS,
  runBusinessDay,
  setMenuPrice,
} from "../src/simulation";

describe("restaurant menu and ingredient simulation", () => {
  it("starts with three menus and bounded ingredient inventories", () => {
    const state = createInitialState();
    expect(state.menus).toHaveLength(3);
    expect(state.ingredients).toHaveLength(INGREDIENTS.length);
    for (const stock of state.ingredients) {
      const definition = INGREDIENTS.find((item) => item.id === stock.id)!;
      expect(stock.quantity).toBeGreaterThan(0);
      expect(stock.quantity).toBeLessThanOrEqual(definition.capacity);
    }
  });

  it("calculates recipe costs from ingredient unit costs", () => {
    const state = createInitialState();
    expect(getMenuCost(state.menus[0])).toBeCloseTo(4.1);
    expect(getMenuCost(state.menus[2])).toBeCloseTo(3);
  });

  it("changes only the selected menu price and clamps the value", () => {
    const state = createInitialState();
    const next = setMenuPrice(state, "pork-bowl", 999);
    expect(next.menus[0].price).toBe(ECONOMY.maximumPrice);
    expect(next.menus[1].price).toBe(state.menus[1].price);
    expect(setMenuPrice(state, "pork-bowl", -10).menus[0].price).toBe(ECONOMY.minimumPrice);
  });

  it("buys ingredients without exceeding storage or cash", () => {
    const state = createInitialState();
    const result = buyIngredient(state, "pork", 200);
    expect(result.purchased).toBe(85);
    expect(result.state.ingredients.find((item) => item.id === "pork")?.quantity).toBe(120);
    expect(result.state.cash).toBeLessThan(state.cash);

    const poorState = { ...state, cash: 1 };
    expect(buyIngredient(poorState, "pork", 20).purchased).toBe(0);
  });

  it("marks a menu unavailable when any recipe ingredient is missing", () => {
    const state = createInitialState();
    const emptyPork = {
      ...state,
      ingredients: state.ingredients.map((item) =>
        item.id === "pork" ? { ...item, quantity: 0 } : item,
      ),
    };
    expect(canPrepareMenu(emptyPork, state.menus[0])).toBe(false);
    expect(canPrepareMenu(emptyPork, state.menus[2])).toBe(true);
  });

  it("allocates daily demand across menus and consumes recipe ingredients", () => {
    const state = createInitialState();
    const next = runBusinessDay(state);
    const report = next.history[0];
    expect(report.menuSales).toHaveLength(3);
    expect(report.customersServed).toBe(report.menuSales.reduce((sum, sale) => sum + sale.sold, 0));
    expect(report.customersServed).toBeLessThanOrEqual(state.staff * ECONOMY.customersPerStaff);
    expect(next.ingredients.find((item) => item.id === "rice")!.quantity).toBe(
      state.ingredients.find((item) => item.id === "rice")!.quantity - report.customersServed,
    );
    expect(next.ingredients.every((item) => item.quantity >= 0)).toBe(true);
  });

  it("records accurate profit and loss across all menu sales", () => {
    const next = runBusinessDay(createInitialState());
    const report = next.history[0];
    expect(report.revenue).toBe(report.menuSales.reduce((sum, sale) => sum + sale.revenue, 0));
    expect(report.ingredientCost).toBe(report.menuSales.reduce((sum, sale) => sum + sale.ingredientCost, 0));
    expect(report.netProfit).toBe(
      report.revenue - report.ingredientCost - report.wages - report.rent - report.utilities - report.tax,
    );
    expect(next.cash).toBe(18_000 + report.netProfit);
  });

  it("keeps demand non-negative and respects staff hiring limits", () => {
    const state = createInitialState();
    expect(estimateCustomerDemand(state)).toBeGreaterThanOrEqual(0);
    expect(changeStaff(state, 1).staff).toBe(3);
    expect(changeStaff({ ...state, staff: 8 }, 1).staff).toBe(8);
  });
});
