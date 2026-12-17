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
  placeSupplierOrder,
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
    expect(next.cash).toBe(
      18_000 + report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
    expect(report.cashAfter).toBe(next.cash);
  });

  it("ignores non-finite menu prices and staff changes", () => {
    const state = createInitialState();
    expect(setMenuPrice(state, "pork-bowl", Number.NaN)).toBe(state);
    expect(setMenuPrice(state, "pork-bowl", Number.POSITIVE_INFINITY)).toBe(state);
    expect(changeStaff(state, Number.NaN)).toBe(state);
    expect(changeStaff(state, Number.POSITIVE_INFINITY)).toBe(state);
  });

  it("rejects non-finite ingredient purchase and supplier order quantities", () => {
    const state = createInitialState();
    const invalidPurchase = buyIngredient(state, "rice", Number.NaN);
    expect(invalidPurchase.state).toBe(state);
    expect(invalidPurchase.purchased).toBe(0);
    expect(invalidPurchase.cost).toBe(0);

    const invalidOrder = placeSupplierOrder(state, "rice", Number.POSITIVE_INFINITY);
    expect(invalidOrder.state).toBe(state);
    expect(invalidOrder.order).toBeNull();
    expect(invalidOrder.reason).toContain("주문 수량");
  });

  it("keeps demand non-negative and respects staff hiring limits", () => {
    const state = createInitialState();
    expect(estimateCustomerDemand(state)).toBeGreaterThanOrEqual(0);
    expect(changeStaff(state, 1).staff).toBe(3);
    expect(changeStaff({ ...state, staff: 8 }, 1).staff).toBe(8);
  });
  it("expires old ingredient batches before the next day of sales", () => {
    const initial = createInitialState();
    const state = {
      ...initial,
      day: 4,
      menus: [],
      ingredientBatches: [
        { id: "old-rice", ingredientId: "rice" as const, quantity: 10, purchasedOn: 1, expiresOn: 3 },
        { id: "fresh-rice", ingredientId: "rice" as const, quantity: 15, purchasedOn: 2, expiresOn: 10 },
      ],
      ingredients: initial.ingredients.map((item) =>
        item.id === "rice" ? { ...item, quantity: 25 } : { ...item, quantity: 0 },
      ),
    };

    const next = runBusinessDay(state);
    expect(next.history[0].expiredIngredients.find((item) => item.id === "rice")?.quantity).toBe(10);
    expect(next.history[0].expiredCost).toBeCloseTo(12);
    expect(next.ingredients.find((item) => item.id === "rice")?.quantity).toBe(15);
    expect(next.ingredientBatches.every((batch) => batch.expiresOn >= state.day)).toBe(true);
  });

  it("consumes the batch with the earliest expiry first", () => {
    const initial = createInitialState();
    const state = {
      ...initial,
      menus: [initial.menus[2]],
      ingredientBatches: [
        ...initial.ingredientBatches.filter((batch) => batch.ingredientId !== "rice"),
        { id: "soon-rice", ingredientId: "rice" as const, quantity: 5, purchasedOn: 1, expiresOn: 5 },
        { id: "later-rice", ingredientId: "rice" as const, quantity: 100, purchasedOn: 1, expiresOn: 20 },
      ],
      ingredients: initial.ingredients.map((item) =>
        item.id === "rice" ? { ...item, quantity: 105 } : item,
      ),
    };

    const next = runBusinessDay(state);
    expect(next.ingredientBatches.find((batch) => batch.id === "soon-rice")).toBeUndefined();
    expect(next.ingredientBatches.find((batch) => batch.id === "later-rice")?.quantity).toBe(70);
  });

  it("assigns a shelf-life date to newly purchased ingredients", () => {
    const state = createInitialState();
    const result = buyIngredient(state, "pork", 10);
    const batch = result.state.ingredientBatches.find((item) => item.id.startsWith("purchase-"));
    expect(batch?.purchasedOn).toBe(state.day);
    expect(batch?.expiresOn).toBe(state.day + 2);
  });

  it("does not charge ingredient purchases twice in cash flow", () => {
    const initial = createInitialState();
    const purchase = buyIngredient(initial, "rice", 20);
    const next = runBusinessDay(purchase.state);
    const report = next.history[0];
    expect(next.cash).toBe(
      purchase.state.cash + report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
    expect(report.netProfit).toBeLessThan(
      report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
  });

  it("reserves storage and pays for supplier orders when they are placed", () => {
    const initial = createInitialState();
    const first = placeSupplierOrder(initial, "pork", 100);
    expect(first.order?.quantity).toBe(85);
    expect(first.state.cash).toBeCloseTo(initial.cash - 85 * 2.1);
    const second = placeSupplierOrder(first.state, "pork", 20);
    expect(second.order).toBeNull();
    expect(second.reason).toContain("창고 공간");
    const manualPurchase = buyIngredient(first.state, "pork", 20);
    expect(manualPurchase.purchased).toBe(0);
  });

  it("delivers supplier orders on their scheduled arrival day", () => {
    const initial = createInitialState();
    const placed = placeSupplierOrder(initial, "rice", 20);
    expect(placed.order?.arrivesOn).toBe(initial.day + 1);
    const noMenuState = { ...placed.state, menus: [] };
    const firstDay = runBusinessDay(noMenuState);
    expect(firstDay.history[0].deliveredOrders).toHaveLength(0);
    const secondDay = runBusinessDay(firstDay);
    expect(secondDay.history[0].deliveredOrders).toEqual([{
      orderId: placed.order!.id,
      supplierName: "동네 정미소",
      ingredientId: "rice",
      quantity: 20,
    }]);
    expect(secondDay.supplierOrders.find((order) => order.id === placed.order!.id)?.status).toBe("delivered");
    expect(secondDay.ingredients.find((item) => item.id === "rice")!.quantity).toBeGreaterThan(100);
  });

  it("does not charge cash again when a prepaid supplier order arrives", () => {
    const initial = createInitialState();
    const placed = placeSupplierOrder(initial, "rice", 20);
    const afterFirstDay = runBusinessDay(placed.state);
    const afterDelivery = runBusinessDay(afterFirstDay);
    const report = afterDelivery.history[0];
    expect(afterDelivery.cash).toBe(
      afterFirstDay.cash + report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
  });
});
