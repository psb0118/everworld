import { describe, expect, it } from "vitest";
import {
  ACQUISITION_POLICY,
  ACQUISITION_TARGETS,
  acquireCompany,
  BUSINESS_TYPES,
  buyIngredient,
  calculateCookMinutes,
  calculateMacroEconomy,
  calculateReviewRating,
  calculateSupplierPriceMultiplier,
  canPrepareMenu,
  changeStaff,
  cleanStore,
  createInitialState,
  developMenu,
  dismissEmployee,
  dismissManager,
  DISTRICT_POLICY,
  DISTRICTS,
  ECONOMY,
  enterRegionMarket,
  estimateCustomerDemand,
  estimateWaitMinutes,
  establishFranchise,
  establishHeadquarters,
  EXPIRY_POLICY,
  FINANCE_POLICY,
  FRANCHISE_POLICY,
  getAccountingSummary,
  getAcquisitionTarget,
  getBrandAverageRating,
  getBusinessType,
  getCreditLimit,
  getDistrict,
  getEffectiveMenuPrice,
  getFranchiseDailyRevenue,
  getIndustryModule,
  getInflationPriceMultiplier,
  getIngredientCapacity,
  getInterestRateMultiplier,
  getInteriorUpgrade,
  getKitchenCapacity,
  getKitchenEquipment,
  getLaborCostMultiplier,
  getLoanDailyInterestRate,
  getLogisticsLevel,
  getMacroDemandMultiplier,
  getMenuCost,
  getModuleIngredientName,
  getModuleIngredientUnit,
  getModuleSupplierName,
  getNextStoreGrade,
  getPurchaseDiscount,
  getRegionMarketForecast,
  getSeatCapacity,
  getSeatUpgrade,
  getServiceCapacity,
  getServiceScore,
  getStaffRole,
  getStaffRoleName,
  getStaffSummary,
  getStoreGrade,
  getSubsidiaryForecast,
  hireEmployee,
  hireManager,
  HEADQUARTERS_POLICY,
  HYGIENE_POLICY,
  INGREDIENTS,
  INTERIOR_UPGRADES,
  isAutoManageActive,
  isMenuDiscounted,
  KITCHEN_EQUIPMENT,
  LOGISTICS_LEVELS,
  MACRO_POLICY,
  MANAGER_POLICY,
  MARKET_POLICY,
  MARKET_REGIONS,
  MENU_DEVELOPMENT,
  moveDistrict,
  openSecondBranch,
  placeSupplierOrder,
  recruitFranchisee,
  removeMenu,
  repayLoan,
  runBusinessDay,
  SEAT_POLICY,
  SEAT_UPGRADES,
  SECOND_STORE_POLICY,
  setAutoManage,
  setAutoOrderRule,
  setAutoRepay,
  setEmployeeWage,
  setExpiryResponse,
  setMenuPrice,
  setRoyaltyRate,
  STAFF_POLICY,
  startBusiness,
  STORE_GRADES,
  SUPPLIERS,
  takeLoan,
  terminateFranchisee,
  trainEmployee,
  upgradeInterior,
  upgradeKitchen,
  upgradeLogistics,
  upgradeSeats,
  type BusinessState,
  type BusinessTypeId,
  type DistrictId,
  type RegionId,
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

    for (const negativeCash of [-1, -100, -10_000]) {
      const insolventState = { ...state, cash: negativeCash };
      const result = buyIngredient(insolventState, "pork", 20);
      expect(result.state).toBe(insolventState);
      expect(result.purchased).toBe(0);
      expect(result.cost).toBe(0);
      expect(result.state.cash).toBe(negativeCash);
      expect(result.state.ingredients).toEqual(insolventState.ingredients);
      expect(result.state.ingredientBatches).toEqual(insolventState.ingredientBatches);
    }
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
      delayDays: 0,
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
    expect(afterDelivery.history[0].deliveredOrders).toHaveLength(1);
    expect(afterDelivery.cash).toBe(
      afterFirstDay.cash + report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
  });
});

describe("menu development and auto ordering", () => {
  it("develops a new menu with a custom recipe, cost, and popularity", () => {
    const state = createInitialState();
    const result = developMenu(state, {
      name: "  두부 볶음밥  ",
      price: 13,
      recipe: [
        { ingredientId: "rice", quantity: 1 },
        { ingredientId: "tofu", quantity: 1 },
        { ingredientId: "vegetables", quantity: 1 },
      ],
    });
    expect(result.menu).not.toBeNull();
    expect(result.menu!.name).toBe("두부 볶음밥");
    expect(result.menu!.price).toBe(13);
    expect(result.state.menus).toHaveLength(4);
    expect(result.state.cash).toBe(state.cash - MENU_DEVELOPMENT.cost);
    expect(getMenuCost(result.menu!)).toBeCloseTo(3);
    expect(result.menu!.popularity).toBeGreaterThanOrEqual(0.6);
    expect(result.menu!.popularity).toBeLessThanOrEqual(1.25);

    const next = runBusinessDay(result.state);
    expect(next.history[0].menuSales).toHaveLength(4);
    expect(next.history[0].menuSales.some((sale) => sale.menuId === result.menu!.id)).toBe(true);
  });

  it("lowers popularity when a new menu repeats an existing recipe", () => {
    const state = createInitialState();
    const recipe = [
      { ingredientId: "rice" as const, quantity: 1 },
      { ingredientId: "pork" as const, quantity: 1 },
      { ingredientId: "tofu" as const, quantity: 1 },
      { ingredientId: "vegetables" as const, quantity: 1 },
    ];
    const first = developMenu(state, { name: "든든 한 상", price: 15, recipe });
    const duplicate = developMenu(first.state, { name: "비슷한 한 상", price: 15, recipe });
    expect(duplicate.menu).not.toBeNull();
    expect(duplicate.menu!.popularity).toBeLessThan(first.menu!.popularity);
    expect(duplicate.menu!.popularity).toBeGreaterThanOrEqual(0.6);
  });

  it("rejects invalid, duplicate, or unaffordable menu development", () => {
    const state = createInitialState();
    const validRecipe = [{ ingredientId: "rice" as const, quantity: 1 }];
    expect(developMenu(state, { name: " ", price: 12, recipe: validRecipe }).reason).toContain("이름");
    expect(developMenu(state, { name: "제육덮밥", price: 12, recipe: validRecipe }).reason).toContain("이름");
    expect(developMenu(state, { name: "아주 긴 이름의 새로운 메뉴입니다", price: 12, recipe: validRecipe }).reason).toContain("이름");
    expect(developMenu(state, { name: "새 메뉴", price: 12, recipe: [] }).reason).toContain("재료");
    expect(developMenu(state, { name: "새 메뉴", price: Number.NaN, recipe: validRecipe }).menu).toBeNull();
    expect(
      developMenu(state, {
        name: "새 메뉴",
        price: 12,
        recipe: [{ ingredientId: "rice", quantity: Number.POSITIVE_INFINITY }],
      }).menu,
    ).toBeNull();
    expect(
      developMenu(state, { name: "새 메뉴", price: 12, recipe: [{ ingredientId: "rice", quantity: 3 }] }).menu,
    ).toBeNull();
    expect(developMenu({ ...state, cash: 10 }, { name: "새 메뉴", price: 12, recipe: validRecipe }).reason).toContain(
      "개발비",
    );
    const full = {
      ...state,
      menus: [
        ...state.menus,
        ...state.menus.map((menu, index) => ({ ...menu, id: `extra-${index}`, name: `${menu.name} ${index}` })),
      ],
    };
    expect(developMenu(full, { name: "새 메뉴", price: 12, recipe: validRecipe }).reason).toContain("최대");
  });

  it("removes a menu while keeping at least one on the list", () => {
    const state = createInitialState();
    const removed = removeMenu(state, "pork-bowl");
    expect(removed.removed).toBe(true);
    expect(removed.state.menus.map((menu) => menu.id)).toEqual(["kimchi-stew", "soybean-stew"]);

    const single = { ...state, menus: [state.menus[0]] };
    const blocked = removeMenu(single, "pork-bowl");
    expect(blocked.removed).toBe(false);
    expect(blocked.reason).toContain("최소");
    expect(removeMenu(state, "missing-menu").removed).toBe(false);
  });

  it("configures auto-order rules and rejects non-finite values", () => {
    const state = createInitialState();
    expect(state.autoOrderRules).toHaveLength(INGREDIENTS.length);
    expect(state.autoOrderRules.every((rule) => !rule.enabled)).toBe(true);

    const next = setAutoOrderRule(state, "pork", { enabled: true, reorderPoint: 25 });
    expect(next.autoOrderRules.find((rule) => rule.ingredientId === "pork")).toMatchObject({
      enabled: true,
      reorderPoint: 25,
      orderQuantity: ECONOMY.purchaseBatch,
    });
    expect(setAutoOrderRule(state, "pork", { reorderPoint: Number.NaN })).toBe(state);
    expect(setAutoOrderRule(state, "pork", { orderQuantity: Number.POSITIVE_INFINITY })).toBe(state);
    expect(
      setAutoOrderRule(state, "pork", { reorderPoint: -5 }).autoOrderRules.find(
        (rule) => rule.ingredientId === "pork",
      )?.reorderPoint,
    ).toBe(0);
    expect(
      setAutoOrderRule(state, "pork", { reorderPoint: 999 }).autoOrderRules.find(
        (rule) => rule.ingredientId === "pork",
      )?.reorderPoint,
    ).toBe(120);
  });

  it("places a prepaid auto order at day start when stock is at or below the reorder point", () => {
    const initial = createInitialState();
    const base = {
      ...initial,
      menus: [],
      ingredientBatches: initial.ingredientBatches.map((batch) =>
        batch.ingredientId === "pork" ? { ...batch, quantity: 18, expiresOn: initial.day + 10 } : batch,
      ),
      ingredients: initial.ingredients.map((item) => (item.id === "pork" ? { ...item, quantity: 18 } : item)),
    };
    const configured = setAutoOrderRule(base, "pork", { enabled: true, reorderPoint: 20 });
    const dayOne = runBusinessDay(configured);
    const report = dayOne.history[0];
    expect(report.autoOrders).toHaveLength(1);
    expect(report.autoOrders[0]).toMatchObject({
      supplierName: "한결 정육점",
      ingredientId: "pork",
      quantity: 20,
      arrivesOn: configured.day + 2,
    });
    const autoOrderCost = 20 * 2.1;
    expect(dayOne.cash).toBe(
      configured.cash - autoOrderCost + report.revenue - report.wages - report.rent - report.utilities - report.tax,
    );
    expect(report.cashAfter).toBe(dayOne.cash);
    expect(dayOne.supplierOrders.find((order) => order.id === report.autoOrders[0].orderId)?.status).toBe("pending");

    const dayTwo = runBusinessDay(dayOne);
    expect(dayTwo.history[0].autoOrders).toHaveLength(0);

    const dayThree = runBusinessDay(dayTwo);
    expect(dayThree.history[0].deliveredOrders.some((delivery) => delivery.orderId === report.autoOrders[0].orderId)).toBe(
      true,
    );
    expect(dayThree.ingredients.find((item) => item.id === "pork")!.quantity).toBe(38);
  });

  it("respects disabled rules, free storage, and available cash for auto orders", () => {
    const initial = createInitialState();
    const noMenu = { ...initial, menus: [] };
    const lowPork = {
      ...noMenu,
      ingredientBatches: noMenu.ingredientBatches.map((batch) =>
        batch.ingredientId === "pork" ? { ...batch, quantity: 18 } : batch,
      ),
      ingredients: noMenu.ingredients.map((item) => (item.id === "pork" ? { ...item, quantity: 18 } : item)),
    };
    expect(runBusinessDay(lowPork).history[0].autoOrders).toHaveLength(0);
    expect(
      runBusinessDay(setAutoOrderRule(lowPork, "pork", { enabled: true, reorderPoint: 10 })).history[0].autoOrders,
    ).toHaveLength(0);

    const nearFull = {
      ...noMenu,
      ingredientBatches: noMenu.ingredientBatches.map((batch) =>
        batch.ingredientId === "pork" ? { ...batch, quantity: 115 } : batch,
      ),
      ingredients: noMenu.ingredients.map((item) => (item.id === "pork" ? { ...item, quantity: 115 } : item)),
    };
    const clamped = runBusinessDay(
      setAutoOrderRule(nearFull, "pork", { enabled: true, reorderPoint: 118, orderQuantity: 50 }),
    );
    expect(clamped.history[0].autoOrders[0]?.quantity).toBe(5);

    const broke = runBusinessDay(
      setAutoOrderRule({ ...lowPork, cash: 1 }, "pork", { enabled: true, reorderPoint: 20 }),
    );
    expect(broke.history[0].autoOrders).toHaveLength(0);
  });
});

describe("supplier prices, reliability, and delivery delays", () => {
  it("changes supplier quotes each day within bounds and uses today's quote for new orders", () => {
    const initial = createInitialState();
    expect(initial.suppliers.every((supplier) => supplier.priceMultiplier === 1)).toBe(true);
    let state: BusinessState = { ...initial, menus: [] };
    const seenQuotes = new Set<number>();
    for (let i = 0; i < 15; i += 1) {
      state = runBusinessDay(state);
      for (const supplier of state.suppliers) {
        const base = SUPPLIERS.find((item) => item.id === supplier.supplierId)!;
        expect(supplier.priceMultiplier).toBeGreaterThanOrEqual(0.82);
        expect(supplier.priceMultiplier).toBeLessThanOrEqual(1.26);
        expect(supplier.unitPrice).toBeCloseTo(Math.round(base.unitPrice * supplier.priceMultiplier * 100) / 100, 5);
        seenQuotes.add(supplier.unitPrice);
      }
    }
    expect(seenQuotes.size).toBeGreaterThan(4);

    const dayTwo = runBusinessDay({ ...initial, menus: [] });
    const riceQuote = dayTwo.suppliers.find((supplier) => supplier.supplierId === "rice-mill")!.unitPrice;
    expect(riceQuote).not.toBe(initial.suppliers.find((supplier) => supplier.supplierId === "rice-mill")!.unitPrice);
    const placed = placeSupplierOrder(dayTwo, "rice", 20);
    expect(placed.order?.unitPrice).toBeCloseTo(riceQuote, 5);
    expect(placed.order?.totalCost).toBeCloseTo(20 * riceQuote, 5);
    expect(placed.state.cash).toBeCloseTo(dayTwo.cash - 20 * riceQuote, 5);
    expect(placed.order?.delayDays).toBe(0);
    const dayThree = runBusinessDay(placed.state);
    expect(dayThree.suppliers.find((supplier) => supplier.supplierId === "rice-mill")!.unitPrice).not.toBeCloseTo(
      riceQuote,
      5,
    );
    expect(dayThree.supplierOrders.find((order) => order.id === placed.order!.id)?.unitPrice).toBeCloseTo(riceQuote, 5);
  });

  it("ships on time for reliable suppliers and raises reliability slightly", () => {
    const initial = createInitialState();
    const placed = placeSupplierOrder(initial, "rice", 20);
    expect(placed.order).not.toBeNull();
    expect(placed.order!.delayDays).toBe(0);
    expect(placed.order!.arrivesOn).toBe(initial.day + 1);
    const dayOne = runBusinessDay({ ...placed.state, menus: [] });
    expect(dayOne.history[0].deliveredOrders).toHaveLength(0);
    const dayTwo = runBusinessDay(dayOne);
    expect(dayTwo.history[0].deliveredOrders).toEqual([
      {
        orderId: placed.order!.id,
        supplierName: "동네 정미소",
        ingredientId: "rice",
        quantity: 20,
        delayDays: 0,
      },
    ]);
    expect(dayTwo.suppliers.find((supplier) => supplier.supplierId === "rice-mill")?.reliability).toBe(92.5);
  });

  it("delays shipments from less reliable suppliers and lowers their reliability", () => {
    const initial = createInitialState();
    const placed = placeSupplierOrder(initial, "tofu", 20);
    expect(placed.order).not.toBeNull();
    expect(placed.order!.delayDays).toBe(1);
    expect(placed.order!.baseArrivesOn).toBe(initial.day + 2);
    expect(placed.order!.arrivesOn).toBe(initial.day + 3);
    let state = placed.state;
    for (let i = 0; i < 3; i += 1) {
      const next = runBusinessDay({ ...state, menus: [] });
      expect(next.history[0].deliveredOrders).toHaveLength(0);
      state = next;
    }
    const delivered = runBusinessDay({ ...state, menus: [] });
    expect(delivered.history[0].deliveredOrders).toEqual([
      {
        orderId: placed.order!.id,
        supplierName: "매일두부",
        ingredientId: "tofu",
        quantity: 20,
        delayDays: 1,
      },
    ]);
    expect(delivered.suppliers.find((supplier) => supplier.supplierId === "tofu-maker")?.reliability).toBe(73);
    expect(delivered.ingredients.find((item) => item.id === "tofu")?.quantity).toBe(55);
  });

  it("can delay a shipment by two days when reliability is low", () => {
    const initial = createInitialState();
    const lowReliabilityState = {
      ...initial,
      day: 5,
      menus: [],
      suppliers: initial.suppliers.map((supplier) =>
        supplier.supplierId === "butcher" ? { ...supplier, reliability: 70 } : supplier,
      ),
    };
    const placed = placeSupplierOrder(lowReliabilityState, "pork", 20);
    expect(placed.order).not.toBeNull();
    expect(placed.order!.delayDays).toBe(2);
    expect(placed.order!.baseArrivesOn).toBe(7);
    expect(placed.order!.arrivesOn).toBe(9);
    let state = placed.state;
    let deliveredReport = null;
    for (let i = 0; i < 6; i += 1) {
      const next = runBusinessDay(state);
      if (next.history[0].deliveredOrders.length > 0) {
        deliveredReport = next;
        break;
      }
      state = next;
    }
    expect(deliveredReport).not.toBeNull();
    expect(deliveredReport!.history[0].deliveredOrders[0]).toMatchObject({
      orderId: placed.order!.id,
      delayDays: 2,
    });
    expect(deliveredReport!.suppliers.find((supplier) => supplier.supplierId === "butcher")?.reliability).toBe(63);
  });
});

describe("expiring ingredient discount and emergency menu adjustment", () => {
  it("validates expiry response toggles", () => {
    const state = createInitialState();
    expect(state.discountExpiring).toBe(false);
    expect(state.emergencyMenuAdjust).toBe(false);
    const discounted = setExpiryResponse(state, { discountExpiring: true });
    expect(discounted.discountExpiring).toBe(true);
    expect(discounted.emergencyMenuAdjust).toBe(false);
    const both = setExpiryResponse(discounted, { emergencyMenuAdjust: true });
    expect(both.discountExpiring).toBe(true);
    expect(both.emergencyMenuAdjust).toBe(true);
    expect(setExpiryResponse(both, { discountExpiring: true })).toBe(both);
    expect(setExpiryResponse(state, { discountExpiring: "yes" as unknown as boolean })).toBe(state);
    expect(setExpiryResponse(state, { emergencyMenuAdjust: 1 as unknown as boolean })).toBe(state);
  });

  it("discounts menus that use ingredients expiring today or tomorrow and raises their demand", () => {
    const initial = createInitialState();
    const expiringState = setExpiryResponse(
      {
        ...initial,
        day: 5,
        ingredientBatches: initial.ingredientBatches.map((batch) => {
          if (batch.ingredientId === "pork") return { ...batch, quantity: 30, expiresOn: 5 };
          return { ...batch, quantity: 80, expiresOn: 20 };
        }),
        ingredients: initial.ingredients.map((item) => ({
          ...item,
          quantity: item.id === "pork" ? 30 : item.id === "rice" ? 100 : 80,
        })),
      },
      { discountExpiring: true },
    );
    const [porkBowl, kimchiStew, soybeanStew] = expiringState.menus;
    expect(isMenuDiscounted(expiringState, porkBowl)).toBe(true);
    expect(isMenuDiscounted(expiringState, kimchiStew)).toBe(true);
    expect(isMenuDiscounted(expiringState, soybeanStew)).toBe(false);
    expect(getEffectiveMenuPrice(expiringState, porkBowl)).toBeCloseTo(14 * (1 - EXPIRY_POLICY.discountRate), 5);
    expect(getEffectiveMenuPrice(expiringState, kimchiStew)).toBeCloseTo(13 * (1 - EXPIRY_POLICY.discountRate), 5);
    expect(getEffectiveMenuPrice(expiringState, soybeanStew)).toBe(12);
    expect(isMenuDiscounted({ ...expiringState, discountExpiring: false }, porkBowl)).toBe(false);

    const regularDemand = estimateCustomerDemand({ ...expiringState, discountExpiring: false });
    const discountedDemand = estimateCustomerDemand(expiringState);
    expect(discountedDemand).toBeGreaterThan(regularDemand);

    const laterState = setExpiryResponse(
      {
        ...expiringState,
        ingredientBatches: expiringState.ingredientBatches.map((batch) =>
          batch.ingredientId === "pork" ? { ...batch, expiresOn: 7 } : batch,
        ),
      },
      { discountExpiring: true },
    );
    expect(isMenuDiscounted(laterState, porkBowl)).toBe(false);
  });

  it("records discounted sales and totals in the daily report", () => {
    const initial = createInitialState();
    const base: BusinessState = {
      ...initial,
      day: 5,
      ingredientBatches: initial.ingredientBatches.map((batch) => {
        if (batch.ingredientId === "pork") return { ...batch, quantity: 60, expiresOn: 5 };
        if (batch.ingredientId === "rice" || batch.ingredientId === "vegetables") {
          return { ...batch, quantity: 120, expiresOn: 20 };
        }
        return { ...batch, quantity: 60, expiresOn: 20 };
      }),
      ingredients: initial.ingredients.map((item) => ({
        ...item,
        quantity: item.id === "rice" || item.id === "vegetables" ? 120 : 60,
      })),
      menus: [initial.menus[0], initial.menus[2]],
    };

    const regularReport = runBusinessDay(base).history[0];
    expect(regularReport.discountAmount).toBe(0);
    expect(regularReport.menuSales.every((sale) => sale.discountAmount === 0)).toBe(true);
    expect(regularReport.menuSales[0].unitPrice).toBe(base.menus[0].price);

    const report = runBusinessDay(setExpiryResponse(base, { discountExpiring: true })).history[0];
    const porkSale = report.menuSales[0];
    const expectedPrice = Math.round(base.menus[0].price * (1 - EXPIRY_POLICY.discountRate) * 100) / 100;
    expect(porkSale.unitPrice).toBeCloseTo(expectedPrice, 5);
    expect(porkSale.sold).toBeGreaterThan(0);
    expect(porkSale.revenue).toBeCloseTo(porkSale.sold * expectedPrice, 5);
    expect(porkSale.discountAmount).toBeCloseTo(porkSale.sold * (base.menus[0].price - expectedPrice), 5);
    expect(report.menuSales[1].unitPrice).toBe(base.menus[1].price);
    expect(report.menuSales[1].discountAmount).toBe(0);
    expect(report.discountAmount).toBeCloseTo(
      report.menuSales.reduce((sum, sale) => sum + sale.discountAmount, 0),
      5,
    );
    expect(report.revenue).toBeCloseTo(report.menuSales.reduce((sum, sale) => sum + sale.revenue, 0), 5);
    expect(report.adjustedSales).toBe(0);
    expect(report.netProfit).toBe(
      report.revenue - report.ingredientCost - report.expiredCost - report.wages - report.rent - report.utilities - report.tax,
    );
  });

  it("redirects unmet menu demand to other menus when emergency adjustment is on", () => {
    const initial = createInitialState();
    const limitedPork: BusinessState = {
      ...initial,
      ingredientBatches: initial.ingredientBatches.map((batch) => {
        if (batch.ingredientId === "pork") return { ...batch, quantity: 5, expiresOn: 10 };
        if (batch.ingredientId === "tofu" || batch.ingredientId === "vegetables") {
          return { ...batch, quantity: 100, expiresOn: 10 };
        }
        return batch;
      }),
      ingredients: initial.ingredients.map((item) => ({
        ...item,
        quantity: item.id === "pork" ? 5 : item.id === "tofu" || item.id === "vegetables" ? 100 : item.quantity,
      })),
      menus: [initial.menus[0], initial.menus[2]],
    };

    const normalReport = runBusinessDay(limitedPork).history[0];
    expect(normalReport.adjustedSales).toBe(0);
    expect(normalReport.menuSales[0].sold).toBe(5);

    const adjusted = runBusinessDay(setExpiryResponse(limitedPork, { emergencyMenuAdjust: true }));
    const report = adjusted.history[0];
    expect(report.menuSales[0].sold).toBe(5);
    expect(report.menuSales[1].sold).toBeGreaterThan(normalReport.menuSales[1].sold);
    expect(report.adjustedSales).toBe(report.menuSales[1].sold - normalReport.menuSales[1].sold);
    expect(report.customersServed).toBe(ECONOMY.startingStaff * ECONOMY.customersPerStaff);
    expect(report.revenue).toBeCloseTo(report.menuSales.reduce((sum, sale) => sum + sale.revenue, 0), 5);
    expect(report.revenue).toBeCloseTo(5 * 14 + report.menuSales[1].sold * 12, 5);
    expect(adjusted.ingredients.every((item) => item.quantity >= 0)).toBe(true);
    expect(runBusinessDay({ ...limitedPork, emergencyMenuAdjust: false }).history[0].adjustedSales).toBe(0);
  });
});

describe("cooking time and kitchen equipment throughput", () => {
  it("shows cooking time for menus and calculates it for developed menus", () => {
    const initial = createInitialState();
    expect(initial.kitchenLevel).toBe(1);
    expect(initial.menus.map((menu) => menu.cookMinutes)).toEqual([12, 15, 10]);
    expect(calculateCookMinutes([{ ingredientId: "rice", quantity: 1 }])).toBe(9);
    expect(
      calculateCookMinutes([
        { ingredientId: "rice", quantity: 2 },
        { ingredientId: "pork", quantity: 2 },
        { ingredientId: "vegetables", quantity: 2 },
        { ingredientId: "tofu", quantity: 2 },
      ]),
    ).toBe(20);
    const developed = developMenu(initial, {
      name: "간단 덮밥",
      price: 11,
      recipe: [
        { ingredientId: "rice", quantity: 1 },
        { ingredientId: "tofu", quantity: 1 },
      ],
    });
    expect(developed.menu?.cookMinutes).toBe(12);
  });

  it("limits daily sales by kitchen cooking minutes", () => {
    const initial = createInitialState();
    const slowMenu: BusinessState = {
      ...initial,
      menus: [{ ...initial.menus[0], cookMinutes: 20 }],
      ingredientBatches: initial.ingredientBatches.map((batch) => ({ ...batch, quantity: 100 })),
      ingredients: initial.ingredients.map((item) => ({ ...item, quantity: 100 })),
    };
    const capacity = getKitchenEquipment(slowMenu).capacityMinutes;
    const limitedNext = runBusinessDay(slowMenu);
    const limitedReport = limitedNext.history[0];
    expect(limitedReport.customersServed).toBe(Math.floor(capacity / 20));
    expect(limitedReport.menuSales[0].sold).toBe(Math.floor(capacity / 20));
    expect(limitedReport.kitchenMinutesUsed).toBe(limitedReport.customersServed * 20);
    expect(limitedReport.kitchenMinutesCapacity).toBe(capacity);
    expect(limitedReport.kitchenLimited).toBe(true);
    expect(limitedNext.ingredients.find((item) => item.id === "pork")?.quantity).toBe(100 - limitedReport.customersServed);

    const fastKitchen: BusinessState = {
      ...slowMenu,
      kitchenLevel: KITCHEN_EQUIPMENT[KITCHEN_EQUIPMENT.length - 1].level,
    };
    const fastReport = runBusinessDay(fastKitchen).history[0];
    expect(fastReport.customersServed).toBe(ECONOMY.startingStaff * ECONOMY.customersPerStaff);
    expect(fastReport.kitchenMinutesUsed).toBe(fastReport.customersServed * 20);
    expect(fastReport.kitchenLimited).toBe(false);
  });

  it("keeps kitchen usage within capacity when emergency menu adjustment redirects demand", () => {
    const initial = createInitialState();
    const state: BusinessState = {
      ...initial,
      menus: [
        { ...initial.menus[0], cookMinutes: 20 },
        { ...initial.menus[2], cookMinutes: 10 },
      ],
      ingredientBatches: initial.ingredientBatches.map((batch) => ({
        ...batch,
        quantity: batch.ingredientId === "pork" ? 5 : 100,
        expiresOn: 10,
      })),
      ingredients: initial.ingredients.map((item) => ({ ...item, quantity: item.id === "pork" ? 5 : 100 })),
    };
    const report = runBusinessDay(setExpiryResponse(state, { emergencyMenuAdjust: true })).history[0];
    expect(report.menuSales[0].sold).toBe(5);
    expect(report.adjustedSales).toBeGreaterThan(0);
    expect(report.kitchenMinutesUsed).toBe(
      report.menuSales.reduce((sum, sale, index) => sum + sale.sold * state.menus[index].cookMinutes, 0),
    );
    expect(report.kitchenMinutesUsed).toBeLessThanOrEqual(report.kitchenMinutesCapacity);
    expect(report.kitchenLimited).toBe(false);
  });

  it("upgrades kitchen equipment with cash and raises daily capacity", () => {
    const initial = createInitialState();
    const levelOne = getKitchenEquipment(initial);
    expect(levelOne.level).toBe(1);
    expect(levelOne.capacityMinutes).toBe(900);
    const first = upgradeKitchen(initial);
    expect(first.upgraded).toBe(true);
    expect(first.state.kitchenLevel).toBe(2);
    expect(first.state.cash).toBe(initial.cash - KITCHEN_EQUIPMENT[1].upgradeCost);
    expect(getKitchenEquipment(first.state).capacityMinutes).toBeGreaterThan(levelOne.capacityMinutes);
    const second = upgradeKitchen(first.state);
    expect(second.upgraded).toBe(true);
    expect(second.state.kitchenLevel).toBe(3);
    const maxed = upgradeKitchen(second.state);
    expect(maxed.upgraded).toBe(false);
    expect(maxed.state).toBe(second.state);
    expect(maxed.reason).toContain("최고");
    const poor = upgradeKitchen({ ...initial, cash: 10 });
    expect(poor.upgraded).toBe(false);
    expect(poor.reason).toContain("비용");
  });
});

describe("staff roles, skill, wage, and satisfaction", () => {
  it("starts with service staff and neutral productivity", () => {
    const state = createInitialState();
    expect(state.employees).toHaveLength(ECONOMY.startingStaff);
    expect(state.staff).toBe(ECONOMY.startingStaff);
    expect(state.employees.every((employee) => employee.role === "service")).toBe(true);
    expect(state.employees.every((employee) => employee.skill === STAFF_POLICY.startingSkill)).toBe(true);
    expect(state.employees.every((employee) => employee.satisfaction === STAFF_POLICY.startingSatisfaction)).toBe(true);
    expect(state.employees.every((employee) => employee.dailyWage === getStaffRole("service").baseWage)).toBe(true);
    expect(getServiceCapacity(state)).toBe(ECONOMY.startingStaff * ECONOMY.customersPerStaff);
    expect(getKitchenCapacity(state)).toBe(getKitchenEquipment(state).capacityMinutes);
    const report = runBusinessDay(state).history[0];
    expect(report.wages).toBe(ECONOMY.startingStaff * getStaffRole("service").baseWage);
  });

  it("hires staff by role with different cost and capacity", () => {
    const initial = createInitialState();
    const kitchenHire = hireEmployee(initial, "kitchen");
    expect(kitchenHire.employee).not.toBeNull();
    expect(kitchenHire.employee?.role).toBe("kitchen");
    expect(kitchenHire.employee?.dailyWage).toBe(getStaffRole("kitchen").baseWage);
    expect(kitchenHire.employee?.skill).toBe(STAFF_POLICY.newHireSkill);
    expect(kitchenHire.state.cash).toBe(initial.cash - getStaffRole("kitchen").hiringCost);
    expect(kitchenHire.state.staff).toBe(3);
    expect(kitchenHire.state.employees).toHaveLength(3);
    expect(getServiceCapacity(kitchenHire.state)).toBe(getServiceCapacity(initial));
    expect(getKitchenCapacity(kitchenHire.state)).toBeGreaterThan(getKitchenCapacity(initial));

    const serviceHire = hireEmployee(initial, "service");
    expect(serviceHire.employee?.role).toBe("service");
    expect(serviceHire.state.cash).toBe(initial.cash - getStaffRole("service").hiringCost);
    expect(getServiceCapacity(serviceHire.state)).toBeGreaterThan(getServiceCapacity(initial));

    const slowMenuBase: BusinessState = {
      ...initial,
      menus: [{ ...initial.menus[0], cookMinutes: 20 }],
      ingredientBatches: initial.ingredientBatches.map((batch) => ({ ...batch, quantity: 100 })),
      ingredients: initial.ingredients.map((item) => ({ ...item, quantity: 100 })),
    };
    const withoutKitchenStaff = runBusinessDay(slowMenuBase).history[0];
    const withKitchenStaffState = hireEmployee(slowMenuBase, "kitchen").state;
    const withKitchenStaff = runBusinessDay(withKitchenStaffState).history[0];
    expect(withoutKitchenStaff.customersServed).toBe(Math.floor(getKitchenCapacity(slowMenuBase) / 20));
    expect(withKitchenStaff.kitchenMinutesCapacity).toBe(getKitchenCapacity(withKitchenStaffState));
    expect(withKitchenStaff.customersServed).toBeGreaterThan(withoutKitchenStaff.customersServed);

    const full: BusinessState = {
      ...initial,
      employees: [
        ...initial.employees,
        ...Array.from({ length: STAFF_POLICY.maxStaff - initial.employees.length }, (_, index) => ({
          ...initial.employees[0],
          id: `extra-${index}`,
          name: `직원 ${index + 3}`,
        })),
      ],
      staff: STAFF_POLICY.maxStaff,
    };
    expect(hireEmployee(full, "service").reason).toContain("최대");
    expect(hireEmployee({ ...initial, cash: 10 }, "service").reason).toContain("비용");
    expect(hireEmployee(initial, "manager" as unknown as "service").reason).toContain("알 수 없는");
  });

  it("updates satisfaction and skill daily based on wage", () => {
    const initial = createInitialState();
    const first = initial.employees[0];
    const second = initial.employees[1];
    const raise = setEmployeeWage(initial, first.id, first.dailyWage + 15);
    expect(raise.employees[0].dailyWage).toBe(130);
    const next = runBusinessDay({ ...raise, menus: [] });
    const report = next.history[0];
    expect(report.wages).toBe(130 + second.dailyWage);
    const raised = next.employees.find((employee) => employee.id === first.id)!;
    const unchanged = next.employees.find((employee) => employee.id === second.id)!;
    expect(raised.satisfaction).toBeGreaterThan(first.satisfaction);
    expect(unchanged.satisfaction).toBeCloseTo(second.satisfaction, 5);
    expect(raised.skill).toBeCloseTo(STAFF_POLICY.startingSkill + STAFF_POLICY.dailySkillGain, 5);
    expect(unchanged.skill).toBeCloseTo(STAFF_POLICY.startingSkill + STAFF_POLICY.dailySkillGain, 5);

    const lower = runBusinessDay({ ...setEmployeeWage(initial, first.id, first.dailyWage - 25), menus: [] });
    expect(lower.employees.find((employee) => employee.id === first.id)!.satisfaction).toBeLessThan(first.satisfaction);

    const unhappy = runBusinessDay({
      ...initial,
      menus: [],
      employees: initial.employees.map((employee) =>
        employee.id === first.id ? { ...employee, satisfaction: 30 } : employee,
      ),
    });
    expect(unhappy.employees.find((employee) => employee.id === first.id)!.skill).toBeCloseTo(
      STAFF_POLICY.startingSkill + STAFF_POLICY.lowSatisfactionSkillGain,
      5,
    );

    expect(setEmployeeWage(initial, first.id, 9999).employees[0].dailyWage).toBe(getStaffRole("service").maxWage);
    expect(setEmployeeWage(initial, first.id, 1).employees[0].dailyWage).toBe(getStaffRole("service").minWage);
    expect(setEmployeeWage(initial, first.id, Number.NaN)).toBe(initial);
  });

  it("trains, dismisses, and protects the last staff member", () => {
    const initial = createInitialState();
    const first = initial.employees[0];
    const trained = trainEmployee(initial, first.id);
    expect(trained.trained).toBe(true);
    expect(trained.state.cash).toBe(initial.cash - STAFF_POLICY.trainingCost);
    expect(trained.state.employees.find((employee) => employee.id === first.id)?.skill).toBe(
      STAFF_POLICY.startingSkill + STAFF_POLICY.trainingSkillGain,
    );
    const maxedState = {
      ...initial,
      employees: initial.employees.map((employee) =>
        employee.id === first.id ? { ...employee, skill: 100 } : employee,
      ),
    };
    const maxed = trainEmployee(maxedState, first.id);
    expect(maxed.trained).toBe(false);
    expect(maxed.reason).toContain("최고");
    expect(trainEmployee({ ...initial, cash: 10 }, first.id).reason).toContain("비용");
    expect(trainEmployee(initial, "missing").reason).toContain("찾을 수");

    const dismissed = dismissEmployee(initial, first.id);
    expect(dismissed.dismissed).toBe(true);
    expect(dismissed.state.employees).toHaveLength(1);
    expect(dismissed.state.staff).toBe(1);
    expect(getServiceCapacity(dismissed.state)).toBeLessThan(getServiceCapacity(initial));
    const last = dismissEmployee(dismissed.state, dismissed.state.employees[0].id);
    expect(last.dismissed).toBe(false);
    expect(last.reason).toContain("최소");
    expect(dismissEmployee(initial, "missing").dismissed).toBe(false);
  });
});

describe("hygiene, service, wait time, and customer reviews", () => {
  it("reports initial hygiene, service, and wait metrics", () => {
    const state = createInitialState();
    expect(state.hygiene).toBe(HYGIENE_POLICY.starting);
    expect(getServiceScore(state)).toBe(62);
    expect(estimateWaitMinutes(state)).toBe(3);
    expect(estimateWaitMinutes({ ...state, menus: [] })).toBe(0);
    const slow = { ...state, menus: [{ ...state.menus[0], cookMinutes: 20 }] };
    expect(estimateWaitMinutes(slow)).toBeGreaterThan(estimateWaitMinutes(state));
  });

  it("calculates review ratings from hygiene, service, and wait time", () => {
    expect(calculateReviewRating(100, 100, 0)).toBe(5);
    expect(calculateReviewRating(0, 0, 60)).toBe(1);
    const mid = calculateReviewRating(70, 62, 3);
    expect(mid).toBe(3.6);
    expect(calculateReviewRating(90, 62, 3)).toBeGreaterThan(mid);
    expect(calculateReviewRating(70, 62, 25)).toBeLessThan(mid);
  });

  it("cleans the store for a hygiene boost and lowers hygiene after a day", () => {
    const initial = createInitialState();
    const cleaned = cleanStore(initial);
    expect(cleaned.cleaned).toBe(true);
    expect(cleaned.state.hygiene).toBeCloseTo(HYGIENE_POLICY.starting + HYGIENE_POLICY.cleaningGain, 5);
    expect(cleaned.state.cash).toBe(initial.cash - HYGIENE_POLICY.cleaningCost);
    expect(cleanStore({ ...initial, hygiene: 95 }).state.hygiene).toBe(100);
    expect(cleanStore({ ...initial, hygiene: 100 }).cleaned).toBe(false);
    expect(cleanStore({ ...initial, cash: 10 }).reason).toContain("비용");

    const next = runBusinessDay({ ...initial, menus: [] });
    expect(next.hygiene).toBeCloseTo(HYGIENE_POLICY.starting - HYGIENE_POLICY.dailyDecay, 5);
    expect(next.history[0].hygieneAfter).toBeCloseTo(next.hygiene, 5);

    const wasteState: BusinessState = {
      ...initial,
      day: 4,
      menus: [],
      ingredientBatches: [
        { id: "old-rice", ingredientId: "rice", quantity: 10, purchasedOn: 1, expiresOn: 3 },
      ],
      ingredients: initial.ingredients.map((item) => ({ ...item, quantity: item.id === "rice" ? 10 : 0 })),
    };
    const wasteDay = runBusinessDay(wasteState);
    expect(wasteDay.hygiene).toBeCloseTo(
      HYGIENE_POLICY.starting - HYGIENE_POLICY.dailyDecay - HYGIENE_POLICY.wastePenalty,
      5,
    );
  });

  it("records reviews, service, and wait time in the daily report", () => {
    const initial = createInitialState();
    const next = runBusinessDay(initial);
    const report = next.history[0];
    expect(report.serviceScore).toBe(62);
    expect(report.waitMinutes).toBe(3);
    expect(report.hygieneAfter).toBeCloseTo(HYGIENE_POLICY.starting - HYGIENE_POLICY.dailyDecay, 5);
    expect(report.reviewRating).toBe(calculateReviewRating(report.hygieneAfter, report.serviceScore, report.waitMinutes));
    expect(report.reviewRating).toBe(3.6);
    expect(report.reviews).toHaveLength(2);
    for (const review of report.reviews) {
      expect(review.author.length).toBeGreaterThan(0);
      expect(review.comment.length).toBeGreaterThan(0);
      expect(review.rating).toBe(report.reviewRating);
    }
    expect(report.reputationAfter).toBeGreaterThan(initial.reputation);
    expect(next.reputation).toBe(report.reputationAfter);

    const dirty = runBusinessDay({ ...initial, hygiene: 20 });
    expect(dirty.history[0].reviewRating).toBeLessThan(report.reviewRating);
    expect(dirty.reputation).toBeLessThan(initial.reputation);
  });

  it("ties service score to staff and wait time to store capacity", () => {
    const initial = createInitialState();
    const trained = trainEmployee(initial, initial.employees[0].id);
    expect(getServiceScore(trained.state)).toBeGreaterThan(getServiceScore(initial));
    const raised = setEmployeeWage(initial, initial.employees[0].id, 150);
    const afterDay = runBusinessDay({ ...raised, menus: [] });
    expect(getServiceScore(afterDay)).toBeGreaterThan(getServiceScore(initial));
    const hired = hireEmployee(initial, "service");
    expect(getServiceCapacity(hired.state)).toBeGreaterThan(getServiceCapacity(initial));
    expect(estimateWaitMinutes(hired.state)).toBeLessThan(estimateWaitMinutes(initial));
  });
});

describe("commercial districts", () => {
  it("starts in the neutral station district and defines districts with distinct traits", () => {
    const state = createInitialState();
    expect(state.districtId).toBe("station");
    expect(DISTRICTS.length).toBeGreaterThanOrEqual(3);
    const district = getDistrict(state);
    expect(district.id).toBe("station");
    expect(district.dailyRent).toBe(180);
    expect(new Set(DISTRICTS.map((item) => item.dailyRent)).size).toBe(DISTRICTS.length);
    const report = runBusinessDay({ ...state, menus: [] }).history[0];
    expect(report.rent).toBe(180);
  });

  it("changes demand, competitor prices, and rent by district", () => {
    const state = createInitialState();
    const baseDemand = estimateCustomerDemand(state);
    const alley = moveDistrict(state, "alley").state;
    const university = moveDistrict(state, "university").state;
    const downtown = moveDistrict(state, "downtown").state;
    expect(estimateCustomerDemand(alley)).toBeLessThan(baseDemand);
    expect(estimateCustomerDemand(university)).toBeGreaterThan(baseDemand);
    expect(estimateCustomerDemand(downtown)).toBeGreaterThan(estimateCustomerDemand(university));
    expect(alley.competitorPrice).toBeLessThan(state.competitorPrice);
    expect(university.competitorPrice).toBeGreaterThan(state.competitorPrice);
    expect(downtown.competitorPrice).toBeGreaterThan(university.competitorPrice);

    const stationNext = runBusinessDay({ ...state, menus: [] });
    const downtownNext = runBusinessDay({ ...downtown, menus: [] });
    expect(downtownNext.history[0].rent).toBe(330);
    expect(downtownNext.competitorPrice).toBeGreaterThan(stationNext.competitorPrice);
    expect(downtown.cash).toBe(state.cash - DISTRICT_POLICY.movingCost);
  });

  it("moves districts with a fee and rejects invalid moves", () => {
    const state = createInitialState();
    const moved = moveDistrict(state, "university");
    expect(moved.moved).toBe(true);
    expect(moved.state.districtId).toBe("university");
    expect(moved.state.cash).toBe(state.cash - DISTRICT_POLICY.movingCost);
    const same = moveDistrict(state, "station");
    expect(same.moved).toBe(false);
    expect(same.reason).toContain("이미");
    const invalid = moveDistrict(state, "moon" as DistrictId);
    expect(invalid.moved).toBe(false);
    expect(invalid.reason).toContain("알 수 없는");
    const poor = moveDistrict({ ...state, cash: 10 }, "downtown");
    expect(poor.moved).toBe(false);
    expect(poor.reason).toContain("비용");
  });
});

describe("seat, kitchen, and interior facility upgrades", () => {
  it("starts with basic seat, kitchen, and interior levels", () => {
    const state = createInitialState();
    expect(state.seatLevel).toBe(1);
    expect(state.kitchenLevel).toBe(1);
    expect(state.interiorLevel).toBe(1);
    expect(getSeatUpgrade(state).seats).toBe(SEAT_UPGRADES[0].seats);
    expect(getSeatCapacity(state)).toBe(SEAT_UPGRADES[0].seats * SEAT_POLICY.turnsPerDay);
    expect(getSeatCapacity(state)).toBeGreaterThanOrEqual(ECONOMY.startingStaff * ECONOMY.customersPerStaff);
    expect(getInteriorUpgrade(state).demandBonus).toBe(0);
    expect(getInteriorUpgrade(state).reviewBonus).toBe(0);
  });

  it("upgrades seats with cash and raises the daily customer limit", () => {
    const initial = createInitialState();
    const first = upgradeSeats(initial);
    expect(first.upgraded).toBe(true);
    expect(first.state.seatLevel).toBe(2);
    expect(first.state.cash).toBe(initial.cash - SEAT_UPGRADES[1].upgradeCost);
    expect(getSeatCapacity(first.state)).toBeGreaterThan(getSeatCapacity(initial));
    const second = upgradeSeats(first.state);
    expect(second.upgraded).toBe(true);
    expect(second.state.seatLevel).toBe(3);
    expect(upgradeSeats(second.state).reason).toContain("최고");
    expect(upgradeSeats({ ...initial, cash: 10 }).reason).toContain("비용");

    const hireOne = hireEmployee(initial, "service").state;
    const hireTwo = hireEmployee(hireOne, "service").state;
    const busyBase: BusinessState = {
      ...hireTwo,
      kitchenLevel: 3,
      reputation: 100,
      menus: [{ ...initial.menus[0], price: 8, cookMinutes: 10 }],
      ingredientBatches: initial.ingredientBatches.map((batch) => ({ ...batch, quantity: 150 })),
      ingredients: initial.ingredients.map((item) => ({ ...item, quantity: 150 })),
    };
    const seatTwo = upgradeSeats(busyBase).state;
    const seatThree = upgradeSeats(seatTwo).state;
    const [reportOne, reportTwo, reportThree] = [busyBase, seatTwo, seatThree].map(
      (state) => runBusinessDay(state).history[0],
    );
    expect(reportOne.customersServed).toBe(getSeatCapacity(busyBase));
    expect(reportTwo.customersServed).toBe(getSeatCapacity(seatTwo));
    expect(reportThree.customersServed).toBe(getServiceCapacity(seatThree));
    expect(reportThree.customersServed).toBeGreaterThan(reportTwo.customersServed);
    expect(reportOne.kitchenLimited).toBe(false);
  });

  it("upgrades interior for more demand and better review ratings", () => {
    const initial = createInitialState();
    const baseDemand = estimateCustomerDemand(initial);
    const baseRating = calculateReviewRating(70, 62, 3);
    const first = upgradeInterior(initial);
    expect(first.upgraded).toBe(true);
    expect(first.state.interiorLevel).toBe(2);
    expect(first.state.cash).toBe(initial.cash - INTERIOR_UPGRADES[1].upgradeCost);
    expect(getInteriorUpgrade(first.state).demandBonus).toBeGreaterThan(0);
    expect(getInteriorUpgrade(first.state).reviewBonus).toBeGreaterThan(0);
    expect(estimateCustomerDemand(first.state)).toBeGreaterThan(baseDemand);
    expect(calculateReviewRating(70, 62, 3, getInteriorUpgrade(first.state).reviewBonus)).toBeGreaterThan(
      baseRating,
    );
    const upgradedReport = runBusinessDay(first.state).history[0];
    const baseReport = runBusinessDay(initial).history[0];
    expect(upgradedReport.reviewRating).toBeGreaterThan(baseReport.reviewRating);
    const second = upgradeInterior(first.state);
    expect(second.upgraded).toBe(true);
    expect(second.state.interiorLevel).toBe(3);
    expect(upgradeInterior(second.state).reason).toContain("최고");
    expect(upgradeInterior({ ...initial, cash: 10 }).reason).toContain("비용");
  });
});

describe("store grade and brand reputation", () => {
  it("starts at grade 1 and maps reputation to store grades", () => {
    const initial = createInitialState();
    expect(initial.brandReviewCount).toBe(0);
    expect(initial.brandRatingTotal).toBe(0);
    expect(getBrandAverageRating(initial)).toBe(0);
    expect(getStoreGrade(initial).level).toBe(1);
    expect(getStoreGrade(initial).name).toBe(STORE_GRADES[0].name);
    expect(getStoreGrade(initial).demandBonus).toBe(0);
    expect(getStoreGrade(initial).reviewBonus).toBe(0);
    expect(getNextStoreGrade(initial)?.minReputation).toBe(55);
    expect(getStoreGrade({ ...initial, reputation: 54.9 }).level).toBe(1);
    expect(getStoreGrade({ ...initial, reputation: 55 }).level).toBe(2);
    expect(getStoreGrade({ ...initial, reputation: 70 }).level).toBe(3);
    expect(getStoreGrade({ ...initial, reputation: 85 }).level).toBe(4);
    expect(getNextStoreGrade({ ...initial, reputation: 85 })).toBeNull();
    const thresholds = STORE_GRADES.map((grade) => grade.minReputation);
    expect(thresholds).toEqual([...thresholds].sort((a, b) => a - b));
    expect(new Set(thresholds).size).toBe(STORE_GRADES.length);
  });

  it("applies grade demand and review bonuses", () => {
    const initial = createInitialState();
    const popular = { ...initial, reputation: 60 };
    const top = { ...initial, reputation: 90 };
    expect(getStoreGrade(popular).level).toBe(2);
    expect(getStoreGrade(popular).demandBonus).toBeGreaterThan(0);
    expect(getStoreGrade(popular).reviewBonus).toBeGreaterThan(0);
    expect(estimateCustomerDemand(popular)).toBeGreaterThan(estimateCustomerDemand(initial));
    expect(estimateCustomerDemand(top)).toBeGreaterThan(estimateCustomerDemand(popular));
    const baseRating = calculateReviewRating(70, 62, 3);
    expect(calculateReviewRating(70, 62, 3, 0, getStoreGrade(popular).reviewBonus)).toBeGreaterThan(baseRating);
    const report = runBusinessDay(popular).history[0];
    expect(report.reviewRating).toBe(
      calculateReviewRating(
        report.hygieneAfter,
        report.serviceScore,
        report.waitMinutes,
        0,
        getStoreGrade(popular).reviewBonus,
      ),
    );
    expect(report.storeGrade).toBe(getStoreGrade({ ...popular, reputation: report.reputationAfter }).name);
  });

  it("tracks cumulative brand reviews and updates grade when reputation rises", () => {
    const initial = createInitialState();
    const dayOne = runBusinessDay(initial);
    const firstReport = dayOne.history[0];
    expect(dayOne.brandReviewCount).toBe(2);
    expect(firstReport.brandReviewCount).toBe(2);
    expect(firstReport.brandAverageRating).toBe(firstReport.reviewRating);
    expect(getBrandAverageRating(dayOne)).toBe(firstReport.brandAverageRating);
    expect(dayOne.brandRatingTotal).toBeCloseTo(
      firstReport.reviews.reduce((sum, review) => sum + review.rating, 0),
      5,
    );

    const dayTwo = runBusinessDay(dayOne);
    expect(dayTwo.brandReviewCount).toBe(4);
    expect(dayTwo.history[0].brandReviewCount).toBe(4);
    expect(dayTwo.brandRatingTotal).toBeCloseTo(
      dayOne.brandRatingTotal + dayTwo.history[0].reviews.reduce((sum, review) => sum + review.rating, 0),
      5,
    );
    expect(getBrandAverageRating(dayTwo)).toBeGreaterThan(0);
    expect(getBrandAverageRating(dayTwo)).toBeLessThanOrEqual(5);

    const rising = runBusinessDay({ ...initial, reputation: 54.9, hygiene: 90 });
    expect(rising.reputation).toBeGreaterThanOrEqual(55);
    expect(getStoreGrade(rising).level).toBe(2);
    expect(rising.history[0].storeGrade).toBe(getStoreGrade(rising).name);
  });
});

describe("manager hiring and automatic store operation", () => {
  it("hires and dismisses a manager and gates auto mode on the manager", () => {
    const initial = createInitialState();
    expect(initial.manager).toBeNull();
    expect(initial.autoManage).toBe(false);
    expect(isAutoManageActive(initial)).toBe(false);
    const blocked = setAutoManage(initial, true);
    expect(blocked.updated).toBe(false);
    expect(blocked.reason).toContain("매니저");
    const hired = hireManager(initial);
    expect(hired.hired).toBe(true);
    expect(hired.state.manager?.name).toBe(MANAGER_POLICY.name);
    expect(hired.state.manager?.dailyWage).toBe(MANAGER_POLICY.dailyWage);
    expect(hired.state.cash).toBe(initial.cash - MANAGER_POLICY.hiringCost);
    expect(isAutoManageActive(hired.state)).toBe(false);
    expect(hireManager(hired.state).reason).toContain("이미");
    expect(hireManager({ ...initial, cash: 10 }).reason).toContain("비용");
    const auto = setAutoManage(hired.state, true);
    expect(auto.updated).toBe(true);
    expect(auto.state.autoManage).toBe(true);
    expect(isAutoManageActive(auto.state)).toBe(true);
    const dismissed = dismissManager(auto.state);
    expect(dismissed.dismissed).toBe(true);
    expect(dismissed.state.manager).toBeNull();
    expect(dismissed.state.autoManage).toBe(false);
    expect(dismissManager(initial).reason).toContain("없");
  });

  it("adds the manager daily wage to wages", () => {
    const initial = createInitialState();
    const baseReport = runBusinessDay({ ...initial, menus: [] }).history[0];
    const hired = hireManager(initial).state;
    const report = runBusinessDay({ ...hired, menus: [] }).history[0];
    expect(report.wages).toBe(baseReport.wages + MANAGER_POLICY.dailyWage);
    expect(report.managerActions).toEqual([]);
  });

  it("automatically cleans the store when hygiene is low while auto mode is on", () => {
    const hired = hireManager(createInitialState()).state;
    const auto = setAutoManage(hired, true).state;
    const dirty: BusinessState = { ...auto, hygiene: 50, menus: [] };
    const next = runBusinessDay(dirty);
    expect(next.history[0].managerActions).toContain("매장 자동 청소");
    expect(next.hygiene).toBeCloseTo(
      50 + HYGIENE_POLICY.cleaningGain - HYGIENE_POLICY.dailyDecay,
      5,
    );
    expect(next.cash).toBeCloseTo(
      dirty.cash -
        HYGIENE_POLICY.cleaningCost -
        (230 + MANAGER_POLICY.dailyWage) -
        ECONOMY.dailyRent -
        ECONOMY.dailyUtilities,
      5,
    );
    const manual = runBusinessDay({ ...dirty, autoManage: false });
    expect(manual.history[0].managerActions).not.toContain("매장 자동 청소");
    expect(manual.hygiene).toBeCloseTo(50 - HYGIENE_POLICY.dailyDecay, 5);
  });

  it("applies expiring-menu discounts and emergency adjustment automatically", () => {
    const initial = createInitialState();
    const auto = setAutoManage(hireManager(initial).state, true).state;
    const expiringDay: BusinessState = { ...auto, day: 2 };
    const discountReport = runBusinessDay(expiringDay).history[0];
    expect(discountReport.discountAmount).toBeGreaterThan(0);
    expect(discountReport.managerActions).toContain("임박 재료 할인");
    const manualDiscount = runBusinessDay({ ...expiringDay, autoManage: false }).history[0];
    expect(manualDiscount.discountAmount).toBe(0);
    expect(manualDiscount.managerActions).not.toContain("임박 재료 할인");

    const limitedPork: BusinessState = {
      ...auto,
      ingredientBatches: initial.ingredientBatches.map((batch) => {
        if (batch.ingredientId === "pork") return { ...batch, quantity: 5, expiresOn: 10 };
        if (batch.ingredientId === "tofu" || batch.ingredientId === "vegetables") {
          return { ...batch, quantity: 100, expiresOn: 10 };
        }
        return batch;
      }),
      ingredients: initial.ingredients.map((item) => ({
        ...item,
        quantity: item.id === "pork" ? 5 : item.id === "tofu" || item.id === "vegetables" ? 100 : item.quantity,
      })),
      menus: [initial.menus[0], initial.menus[2]],
    };
    const adjustReport = runBusinessDay(limitedPork).history[0];
    expect(adjustReport.adjustedSales).toBeGreaterThan(0);
    expect(adjustReport.managerActions).toContain("긴급 메뉴 조정");
    const manualAdjust = runBusinessDay({ ...limitedPork, autoManage: false }).history[0];
    expect(manualAdjust.adjustedSales).toBe(0);
    expect(manualAdjust.managerActions).not.toContain("긴급 메뉴 조정");
  });
});

describe("second store and branch profit and loss", () => {
  it("opens a second store in a chosen district with an opening cost", () => {
    const initial = createInitialState();
    expect(initial.secondBranch).toBeNull();
    expect(initial.totalRevenue).toBe(0);
    expect(initial.totalNetProfit).toBe(0);
    const opened = openSecondBranch(initial, "university");
    expect(opened.opened).toBe(true);
    expect(opened.state.cash).toBe(initial.cash - SECOND_STORE_POLICY.openingCost);
    const branch = opened.state.secondBranch;
    expect(branch).not.toBeNull();
    expect(branch?.businessName).toBe(SECOND_STORE_POLICY.name);
    expect(branch?.districtId).toBe("university");
    expect(branch?.day).toBe(initial.day);
    expect(branch?.cash).toBe(0);
    expect(branch?.autoOrderRules.every((rule) => rule.enabled)).toBe(true);
    expect(branch?.discountExpiring).toBe(true);
    expect(branch?.emergencyMenuAdjust).toBe(true);
    expect(branch?.ingredientBatches.every((batch) => batch.expiresOn >= initial.day)).toBe(true);
    expect(openSecondBranch(opened.state, "station").reason).toContain("이미");
    expect(openSecondBranch(initial, "moon" as DistrictId).reason).toContain("알 수 없는");
    expect(openSecondBranch({ ...initial, cash: 10 }, "station").reason).toContain("비용");
    const later = openSecondBranch({ ...initial, day: 5 }, "station").state.secondBranch;
    expect(later?.day).toBe(5);
    expect(later?.ingredientBatches.every((batch) => batch.expiresOn >= 5)).toBe(true);
  });

  it("runs both stores each day and records per-branch profit and loss", () => {
    const initial = createInitialState();
    const opened = openSecondBranch(initial, "station").state;
    const next = runBusinessDay(opened);
    const mainReport = next.history[0];
    const branch = next.secondBranch;
    expect(branch).not.toBeNull();
    if (!branch) throw new Error("missing second branch");
    const branchReport = branch.history[0];
    expect(mainReport.branchResults).toHaveLength(1);
    const result = mainReport.branchResults[0];
    expect(result.branchName).toBe(SECOND_STORE_POLICY.name);
    expect(result.districtId).toBe("station");
    expect(result.districtName).toBe(getDistrict(initial).name);
    expect(result.customersServed).toBe(branchReport.customersServed);
    expect(result.revenue).toBe(branchReport.revenue);
    expect(result.rent).toBe(180);
    expect(result.wages).toBe(230);
    expect(result.netProfit).toBe(branchReport.netProfit);
    expect(branchReport.netProfit).toBe(
      branchReport.revenue -
        branchReport.ingredientCost -
        branchReport.expiredCost -
        branchReport.wages -
        branchReport.rent -
        branchReport.utilities -
        branchReport.tax,
    );
    expect(next.day).toBe(2);
    expect(branch.day).toBe(2);
    expect(next.totalNetProfit).toBe(mainReport.netProfit);
    expect(next.totalRevenue).toBe(mainReport.revenue);
    expect(branch.totalNetProfit).toBe(branchReport.netProfit);
    expect(branch.totalRevenue).toBe(branchReport.revenue);
    expect(branch.cash).toBe(0);
    expect(mainReport.cashAfter).toBe(next.cash);
    expect(branchReport.cashAfter).toBe(next.cash);

    const dayTwo = runBusinessDay(next);
    const branchTwo = dayTwo.secondBranch;
    if (!branchTwo) throw new Error("missing second branch");
    const mainReportTwo = dayTwo.history[0];
    const branchReportTwo = branchTwo.history[0];
    expect(dayTwo.totalNetProfit).toBeCloseTo(next.totalNetProfit + mainReportTwo.netProfit, 5);
    expect(branchTwo.totalNetProfit).toBeCloseTo(branch.totalNetProfit + branchReportTwo.netProfit, 5);
    expect(mainReportTwo.branchResults[0].netProfit).toBe(branchReportTwo.netProfit);
    expect(dayTwo.cash).toBe(branchReportTwo.cashAfter);
  });

  it("uses the chosen branch district for rent and district details", () => {
    const initial = createInitialState();
    const opened = openSecondBranch(initial, "downtown").state;
    const next = runBusinessDay(opened);
    const branch = next.secondBranch;
    if (!branch) throw new Error("missing second branch");
    const branchReport = branch.history[0];
    const result = next.history[0].branchResults[0];
    expect(branchReport.rent).toBe(330);
    expect(result.rent).toBe(330);
    expect(result.districtId).toBe("downtown");
    expect(result.districtName).toBe("번화가 중심가");
    expect(result.netProfit).toBe(branchReport.netProfit);
  });
});

describe("headquarters, logistics, and group purchasing", () => {
  it("requires a second store and cash to establish headquarters", () => {
    const initial = createInitialState();
    expect(initial.headquarters).toEqual({ established: false, logisticsLevel: 0 });
    expect(getLogisticsLevel(initial).level).toBe(0);
    expect(getPurchaseDiscount(initial)).toBe(0);
    const noBranch = establishHeadquarters(initial);
    expect(noBranch.established).toBe(false);
    expect(noBranch.reason).toContain("두 번째 매장");
    const withBranch = openSecondBranch(initial, "station").state;
    const poor = establishHeadquarters({ ...withBranch, cash: 10 });
    expect(poor.established).toBe(false);
    expect(poor.reason).toContain("비용");
    const hq = establishHeadquarters(withBranch);
    expect(hq.established).toBe(true);
    expect(hq.state.cash).toBe(withBranch.cash - HEADQUARTERS_POLICY.openingCost);
    expect(hq.state.headquarters).toEqual({ established: true, logisticsLevel: 0 });
    expect(establishHeadquarters(hq.state).reason).toContain("이미");
  });

  it("upgrades logistics levels with cash and raises capacity and delivery speed", () => {
    const withBranch = openSecondBranch(createInitialState(), "station").state;
    const notReady = upgradeLogistics(withBranch);
    expect(notReady.upgraded).toBe(false);
    expect(notReady.reason).toContain("본사");
    const hq = establishHeadquarters(withBranch).state;
    expect(upgradeLogistics({ ...hq, cash: 10 }).reason).toContain("비용");
    expect(getLogisticsLevel(hq).level).toBe(0);
    expect(getIngredientCapacity(hq, INGREDIENTS[0])).toBe(INGREDIENTS[0].capacity);
    const levelOne = upgradeLogistics(hq);
    expect(levelOne.upgraded).toBe(true);
    expect(levelOne.state.cash).toBe(hq.cash - LOGISTICS_LEVELS[1].upgradeCost);
    expect(levelOne.state.headquarters.logisticsLevel).toBe(1);
    expect(getPurchaseDiscount(levelOne.state)).toBe(LOGISTICS_LEVELS[1].purchaseDiscount);
    expect(getIngredientCapacity(levelOne.state, INGREDIENTS[0])).toBeGreaterThan(
      getIngredientCapacity(hq, INGREDIENTS[0]),
    );
    const levelTwo = upgradeLogistics(levelOne.state);
    expect(levelTwo.upgraded).toBe(true);
    expect(levelTwo.state.headquarters.logisticsLevel).toBe(2);
    expect(getLogisticsLevel(levelTwo.state).deliverySpeedup).toBe(1);
    expect(getIngredientCapacity(levelTwo.state, INGREDIENTS[0])).toBeGreaterThan(
      getIngredientCapacity(levelOne.state, INGREDIENTS[0]),
    );
    expect(upgradeLogistics(levelTwo.state).reason).toContain("최고");
  });

  it("applies group purchase discounts to immediate buys and supplier orders", () => {
    const initial = createInitialState();
    const hq = establishHeadquarters(openSecondBranch(initial, "station").state).state;
    const groupBuy = upgradeLogistics(hq).state;
    const discount = LOGISTICS_LEVELS[1].purchaseDiscount;
    const bought = buyIngredient(groupBuy, "rice", 10);
    expect(bought.purchased).toBe(10);
    expect(bought.cost).toBeCloseTo(10 * INGREDIENTS[0].unitCost * (1 - discount), 5);
    expect(bought.state.cash).toBeCloseTo(groupBuy.cash - bought.cost, 5);
    const baseOrder = placeSupplierOrder(hq, "pork", 20);
    expect(baseOrder.order?.unitPrice).toBeCloseTo(2.1, 5);
    expect(baseOrder.order?.baseArrivesOn).toBe(3);
    const groupOrder = placeSupplierOrder(groupBuy, "pork", 20);
    expect(groupOrder.order?.unitPrice).toBeCloseTo(2.1 * (1 - discount), 5);
    expect(groupOrder.order?.totalCost).toBeCloseTo(20 * 2.1 * (1 - discount), 5);
    expect(groupOrder.order?.baseArrivesOn).toBe(3);
    const central = upgradeLogistics(groupBuy).state;
    const centralOrder = placeSupplierOrder(central, "pork", 20);
    expect(centralOrder.order?.unitPrice).toBeCloseTo(
      Math.round(2.1 * (1 - LOGISTICS_LEVELS[2].purchaseDiscount) * 100) / 100,
      5,
    );
    expect(centralOrder.order?.baseArrivesOn).toBe(2);
    const riceCapacity = getIngredientCapacity(central, INGREDIENTS[0]);
    expect(riceCapacity).toBeGreaterThan(INGREDIENTS[0].capacity);
    const bulk = buyIngredient(central, "rice", 500);
    expect(bulk.purchased).toBe(riceCapacity - 100);
  });

  it("shares headquarters benefits with the second store", () => {
    const withBranch = openSecondBranch(createInitialState(), "station").state;
    const hq = upgradeLogistics(establishHeadquarters(withBranch).state).state;
    const next = runBusinessDay(hq);
    expect(next.secondBranch?.headquarters).toEqual(next.headquarters);
    expect(next.history[0].branchResults).toHaveLength(1);
  });
});

describe("franchise and franchisee management", () => {
  it("requires headquarters and cash to establish a franchise", () => {
    const initial = createInitialState();
    expect(initial.franchise.established).toBe(false);
    expect(initial.franchise.royaltyRate).toBe(FRANCHISE_POLICY.defaultRoyaltyRate);
    expect(initial.franchise.franchisees).toEqual([]);
    const noHq = establishFranchise(initial);
    expect(noHq.established).toBe(false);
    expect(noHq.reason).toContain("본사");
    const branchOnly = openSecondBranch(initial, "station").state;
    expect(establishFranchise(branchOnly).reason).toContain("본사");
    const hq = establishHeadquarters(branchOnly).state;
    const poor = establishFranchise({ ...hq, cash: 10 });
    expect(poor.established).toBe(false);
    expect(poor.reason).toContain("비용");
    const franchise = establishFranchise(hq);
    expect(franchise.established).toBe(true);
    expect(franchise.state.cash).toBe(hq.cash - FRANCHISE_POLICY.openingCost);
    expect(franchise.state.franchise.established).toBe(true);
    expect(establishFranchise(franchise.state).reason).toContain("이미");
  });

  it("recruits, limits, and terminates franchisees", () => {
    const initial = createInitialState();
    const branchOnly = openSecondBranch(initial, "station").state;
    const notReady = recruitFranchisee(branchOnly, "station");
    expect(notReady.recruited).toBe(false);
    expect(notReady.reason).toContain("프랜차이즈");
    const hq = establishHeadquarters(branchOnly).state;
    const state = establishFranchise(hq).state;
    expect(recruitFranchisee(state, "moon" as DistrictId).reason).toContain("알 수 없는");
    expect(recruitFranchisee({ ...state, cash: 10 }, "station").reason).toContain("비용");
    expect(recruitFranchisee({ ...state, reputation: 0 }, "station").reason).toContain("평판");
    const recruited = recruitFranchisee(state, "university");
    expect(recruited.recruited).toBe(true);
    expect(recruited.state.franchise.franchisees).toHaveLength(1);
    expect(recruited.franchisee?.districtId).toBe("university");
    expect(recruited.franchisee?.satisfaction).toBe(FRANCHISE_POLICY.startingSatisfaction);
    expect(recruited.state.cash).toBe(
      state.cash - FRANCHISE_POLICY.recruitingCost + FRANCHISE_POLICY.franchiseFee,
    );
    expect(recruited.state.franchise.totalFees).toBe(FRANCHISE_POLICY.franchiseFee);
    expect(recruited.state.franchise.totalRecruitingCosts).toBe(FRANCHISE_POLICY.recruitingCost);

    let full = state;
    for (let i = 0; i < FRANCHISE_POLICY.maxFranchisees; i += 1) {
      const result = recruitFranchisee(full, "station");
      expect(result.recruited).toBe(true);
      full = result.state;
    }
    expect(full.franchise.franchisees).toHaveLength(FRANCHISE_POLICY.maxFranchisees);
    expect(recruitFranchisee(full, "station").reason).toContain("최대");

    const targetId = recruited.franchisee?.id;
    if (!targetId) throw new Error("missing franchisee");
    const terminated = terminateFranchisee(recruited.state, targetId);
    expect(terminated.terminated).toBe(true);
    expect(terminated.state.franchise.franchisees).toHaveLength(0);
    expect(terminateFranchisee(recruited.state, "missing").reason).toContain("찾을 수 없");
  });

  it("sets royalty rates and records daily royalty income", () => {
    const initial = createInitialState();
    const branchOnly = openSecondBranch(initial, "station").state;
    const hq = establishHeadquarters(branchOnly).state;
    const base = establishFranchise(hq).state;
    expect(setRoyaltyRate(branchOnly, 0.05).reason).toContain("프랜차이즈");
    const invalid = setRoyaltyRate(base, Number.NaN);
    expect(invalid.updated).toBe(false);
    expect(invalid.state).toBe(base);
    expect(invalid.reason).toContain("올바르지");
    expect(setRoyaltyRate(base, 0.5).state.franchise.royaltyRate).toBe(FRANCHISE_POLICY.maxRoyaltyRate);
    expect(setRoyaltyRate(base, 0).state.franchise.royaltyRate).toBe(FRANCHISE_POLICY.minRoyaltyRate);
    const updated = setRoyaltyRate(base, 0.05);
    expect(updated.updated).toBe(true);
    expect(updated.state.franchise.royaltyRate).toBe(0.05);

    const recruited = recruitFranchisee(base, "downtown");
    if (!recruited.franchisee) throw new Error("missing franchisee");
    const next = runBusinessDay(recruited.state);
    const mainReport = next.history[0];
    const expectedRevenue = getFranchiseDailyRevenue(recruited.state, "downtown");
    const expectedRoyalty = Math.round(expectedRevenue * FRANCHISE_POLICY.defaultRoyaltyRate * 100) / 100;
    expect(mainReport.royaltyIncome).toBe(expectedRoyalty);
    expect(mainReport.franchiseResults).toHaveLength(1);
    expect(mainReport.franchiseResults[0].districtId).toBe("downtown");
    expect(mainReport.franchiseResults[0].districtName).toBe("번화가 중심가");
    expect(mainReport.franchiseResults[0].revenue).toBe(expectedRevenue);
    expect(mainReport.franchiseResults[0].royalty).toBe(expectedRoyalty);
    expect(mainReport.franchiseResults[0].left).toBe(false);
    expect(next.franchise.totalRoyalties).toBeCloseTo(expectedRoyalty, 5);
    expect(next.franchise.franchisees).toHaveLength(1);
    expect(next.franchise.franchisees[0].totalRoyalties).toBeCloseTo(expectedRoyalty, 5);
    expect(next.franchise.franchisees[0].lastRoyalty).toBeCloseTo(expectedRoyalty, 5);
    expect(next.franchise.franchisees[0].satisfaction).toBeCloseTo(
      FRANCHISE_POLICY.startingSatisfaction + FRANCHISE_POLICY.dailySatisfactionBase,
      5,
    );
    expect(mainReport.netProfit).toBeCloseTo(
      mainReport.revenue -
        mainReport.ingredientCost -
        mainReport.expiredCost -
        mainReport.wages -
        mainReport.rent -
        mainReport.utilities +
        mainReport.royaltyIncome -
        mainReport.tax,
      5,
    );
  });

  it("raises franchisee satisfaction with logistics and lower royalties and closes unhappy franchisees", () => {
    const hq = establishHeadquarters(openSecondBranch(createInitialState(), "station").state).state;
    const central = upgradeLogistics(upgradeLogistics(hq).state).state;
    const franchise = establishFranchise(central).state;
    const recruited = recruitFranchisee(franchise, "station");
    if (!recruited.franchisee) throw new Error("missing franchisee");
    const lowRate = setRoyaltyRate(recruited.state, FRANCHISE_POLICY.minRoyaltyRate).state;
    const supported = runBusinessDay(lowRate);
    expect(supported.franchise.franchisees[0].satisfaction).toBeCloseTo(
      FRANCHISE_POLICY.startingSatisfaction +
        FRANCHISE_POLICY.dailySatisfactionBase +
        FRANCHISE_POLICY.logisticsSupportPerLevel * 2 +
        (FRANCHISE_POLICY.defaultRoyaltyRate - FRANCHISE_POLICY.minRoyaltyRate) *
          FRANCHISE_POLICY.royaltySensitivity,
      5,
    );

    const unhappy = {
      ...recruited.state,
      franchise: {
        ...recruited.state.franchise,
        franchisees: recruited.state.franchise.franchisees.map((item) => ({ ...item, satisfaction: 29 })),
      },
    };
    const left = runBusinessDay(unhappy);
    expect(left.history[0].franchiseResults).toHaveLength(1);
    expect(left.history[0].franchiseResults[0].left).toBe(true);
    expect(left.history[0].royaltyIncome).toBe(0);
    expect(left.franchise.franchisees).toHaveLength(0);
  });
});

describe("loans, interest, tax, and cash flow management", () => {
  it("limits and issues a loan with a daily interest rate", () => {
    const initial = createInitialState();
    expect(initial.finance.loan).toBeNull();
    expect(initial.finance.autoRepay).toBe(false);
    expect(initial.finance.totalTaxPaid).toBe(0);
    const limit = getCreditLimit(initial);
    expect(limit).toBe(
      FINANCE_POLICY.baseCreditLimit + initial.reputation * FINANCE_POLICY.creditLimitPerReputation,
    );
    expect(takeLoan(initial, Number.NaN).taken).toBe(false);
    expect(takeLoan(initial, 0).taken).toBe(false);
    expect(takeLoan(initial, limit + 1).reason).toContain("한도");
    expect(takeLoan(initial, 100).reason).toContain("최소");
    const loaned = takeLoan(initial, 2000);
    expect(loaned.taken).toBe(true);
    expect(loaned.state.cash).toBe(initial.cash + 2000);
    expect(loaned.state.finance.loan?.principal).toBe(2000);
    expect(loaned.state.finance.loan?.dailyInterestRate).toBe(FINANCE_POLICY.dailyInterestRate);
    expect(loaned.state.finance.loan?.borrowedOn).toBe(initial.day);
    expect(loaned.state.finance.totalBorrowed).toBe(2000);
    expect(takeLoan(loaned.state, 500).reason).toContain("이미");
  });

  it("charges daily interest, lowers taxable profit, and reports operating cash flow", () => {
    const initial = createInitialState();
    const baseReport = runBusinessDay(initial).history[0];
    const loaned = takeLoan(initial, 2000).state;
    const next = runBusinessDay(loaned);
    const report = next.history[0];
    const interest = Math.round(2000 * FINANCE_POLICY.dailyInterestRate * 100) / 100;
    expect(report.interestExpense).toBe(interest);
    expect(report.tax).toBeCloseTo(
      Math.max(
        0,
        (baseReport.revenue -
          baseReport.ingredientCost -
          baseReport.expiredCost -
          baseReport.wages -
          baseReport.rent -
          baseReport.utilities +
          baseReport.royaltyIncome -
          interest) *
          ECONOMY.taxRate,
      ),
      5,
    );
    expect(report.netProfit).toBeCloseTo(
      report.revenue -
        report.ingredientCost -
        report.expiredCost -
        report.wages -
        report.rent -
        report.utilities +
        report.royaltyIncome -
        report.interestExpense -
        report.tax,
      5,
    );
    expect(report.operatingCashFlow).toBeCloseTo(
      report.revenue -
        report.wages -
        report.rent -
        report.utilities -
        report.tax +
        report.royaltyIncome -
        report.interestExpense,
      5,
    );
    expect(report.loanRepayment).toBe(0);
    expect(report.netCashFlow).toBeCloseTo(report.operatingCashFlow, 5);
    expect(next.finance.totalInterestPaid).toBeCloseTo(interest, 5);
    expect(next.finance.totalTaxPaid).toBeCloseTo(report.tax, 5);
    expect(next.finance.loan?.principal).toBe(2000);
    expect(next.cash).toBeCloseTo(loaned.cash + report.netCashFlow, 5);
  });

  it("repays part or all of a loan within available cash", () => {
    const initial = createInitialState();
    const loaned = takeLoan(initial, 2000).state;
    expect(repayLoan(initial, 500).reason).toContain("대출");
    expect(repayLoan(loaned, Number.NaN).repaid).toBe(0);
    const partial = repayLoan(loaned, 500);
    expect(partial.repaid).toBe(500);
    expect(partial.state.cash).toBe(loaned.cash - 500);
    expect(partial.state.finance.loan?.principal).toBe(1500);
    expect(partial.state.finance.totalRepaid).toBe(500);
    const cashLimited = repayLoan({ ...loaned, cash: 100 }, 500);
    expect(cashLimited.repaid).toBe(100);
    expect(cashLimited.state.cash).toBe(0);
    expect(cashLimited.state.finance.loan?.principal).toBe(1900);
    expect(repayLoan({ ...loaned, cash: 0 }, 500).reason).toContain("현금");
    const paidOff = repayLoan(loaned, 5000);
    expect(paidOff.repaid).toBe(2000);
    expect(paidOff.state.cash).toBe(loaned.cash - 2000);
    expect(paidOff.state.finance.loan).toBeNull();
    expect(paidOff.state.finance.totalRepaid).toBe(2000);
  });

  it("auto repays loans above the cash reserve after a business day", () => {
    const initial = createInitialState();
    const loaned = takeLoan({ ...initial, cash: 200 }, 2000).state;
    const invalid = setAutoRepay(loaned, "yes" as unknown as boolean);
    expect(invalid.updated).toBe(false);
    const auto = setAutoRepay(loaned, true);
    expect(auto.updated).toBe(true);
    expect(auto.state.finance.autoRepay).toBe(true);
    const next = runBusinessDay({ ...auto.state, menus: [] });
    const report = next.history[0];
    expect(report.interestExpense).toBeCloseTo(6, 5);
    expect(report.loanRepayment).toBeCloseTo(1229, 5);
    expect(next.cash).toBeCloseTo(500, 5);
    expect(next.finance.loan?.principal).toBeCloseTo(771, 5);
    expect(next.finance.totalRepaid).toBeCloseTo(1229, 5);
    expect(report.netCashFlow).toBeCloseTo(report.operatingCashFlow - report.loanRepayment, 5);
    const manual = runBusinessDay({ ...loaned, menus: [] });
    expect(manual.history[0].loanRepayment).toBe(0);
    expect(manual.finance.loan?.principal).toBe(2000);
  });
});

describe("industry selection startup system", () => {
  it("defines industry profiles with valid starting conditions", () => {
    expect(BUSINESS_TYPES.map((type) => type.name)).toEqual(
      expect.arrayContaining(["음식점", "카페", "편의점", "마트", "호텔", "공장"]),
    );
    expect(new Set(BUSINESS_TYPES.map((type) => type.id)).size).toBe(BUSINESS_TYPES.length);
    expect(BUSINESS_TYPES.filter((type) => type.playable).map((type) => type.id)).toEqual([
      "restaurant",
      "cafe",
      "convenience",
      "mart",
      "hotel",
      "factory",
    ]);
    for (const type of BUSINESS_TYPES) {
      expect(type.startingCash).toBeGreaterThan(0);
      expect(type.startingReputation).toBeGreaterThan(0);
      expect(type.description.length).toBeGreaterThan(0);
      expect(type.tagline.length).toBeGreaterThan(0);
      expect(type.highlights.length).toBeGreaterThan(0);
      expect(DISTRICTS.some((district) => district.id === type.startingDistrictId)).toBe(true);
    }
    const restaurant = getBusinessType("restaurant");
    expect(restaurant.startingCash).toBe(ECONOMY.startingCash);
    expect(restaurant.startingDistrictId).toBe("station");
  });

  it("starts every industry and rejects unknown industries", () => {
    for (const type of BUSINESS_TYPES) {
      const started = startBusiness(type.id);
      expect(started.state).not.toBeNull();
      if (!started.state) throw new Error(`${type.id} should start`);
      expect(started.state.businessType).toBe(type.id);
      expect(started.state.businessName).toBe(type.defaultName);
      expect(started.state.cash).toBe(type.startingCash);
      expect(started.state.reputation).toBe(type.startingReputation);
      expect(started.state.districtId).toBe(type.startingDistrictId);
    }
    const unknown = startBusiness("spaceport" as BusinessTypeId);
    expect(unknown.state).toBeNull();
    expect(unknown.reason).toContain("알 수 없는");
  });

  it("uses the selected industry profile for the initial state", () => {
    const initial = createInitialState();
    expect(initial.businessType).toBe("restaurant");
    expect(initial.businessName).toBe("우리 식당");
    expect(initial.cash).toBe(ECONOMY.startingCash);
    const cafe = createInitialState("cafe");
    const definition = getBusinessType("cafe");
    expect(cafe.businessType).toBe("cafe");
    expect(cafe.businessName).toBe(definition.defaultName);
    expect(cafe.cash).toBe(definition.startingCash);
    expect(cafe.reputation).toBe(definition.startingReputation);
    expect(cafe.districtId).toBe(definition.startingDistrictId);
    expect(getBusinessType("hotel").startingCash).toBeGreaterThan(ECONOMY.startingCash);
  });

  it("keeps the selected industry when opening a second branch", () => {
    const started = startBusiness("restaurant").state;
    if (!started) throw new Error("restaurant should start");
    const opened = openSecondBranch(started, "alley");
    expect(opened.opened).toBe(true);
    expect(opened.state.secondBranch?.businessType).toBe("restaurant");
    expect(opened.state.secondBranch?.businessName).toBe(SECOND_STORE_POLICY.name);
  });
});

describe("cafe, convenience, mart, hotel, and factory operation modules", () => {
  const nonRestaurantTypes: BusinessTypeId[] = ["cafe", "convenience", "mart", "hotel", "factory"];

  it("defines distinct products, materials, and suppliers for every module", () => {
    for (const type of BUSINESS_TYPES) {
      const module = getIndustryModule(type.id);
      expect(module.businessType).toBe(type.id);
      expect(module.operationName).toContain(type.name);
      expect(module.products.length).toBeGreaterThanOrEqual(3);
      expect(new Set(module.products.map((product) => product.id)).size).toBe(module.products.length);
      for (const product of module.products) {
        expect(product.name.length).toBeGreaterThan(0);
        expect(product.price).toBeGreaterThanOrEqual(ECONOMY.minimumPrice);
        expect(product.price).toBeLessThanOrEqual(ECONOMY.maximumPrice);
        expect(product.recipe.length).toBeGreaterThan(0);
        expect(
          product.recipe.every(
            (part) => part.quantity > 0 && INGREDIENTS.some((item) => item.id === part.ingredientId),
          ),
        ).toBe(true);
      }
      expect(new Set(Object.values(module.ingredientNames)).size).toBe(INGREDIENTS.length);
      expect(Object.values(module.supplierNames).every((name) => name.length > 0)).toBe(true);
      expect(module.demandMultiplier).toBeGreaterThan(0);
      expect(module.competitorPriceMultiplier).toBeGreaterThan(0);
      expect(module.utilitiesMultiplier).toBeGreaterThan(0);
    }
    expect(getIndustryModule("cafe").products.map((product) => product.name)).not.toEqual(
      getIndustryModule("restaurant").products.map((product) => product.name),
    );
    expect(getIndustryModule("cafe").introDescription).not.toBe(getIndustryModule("factory").introDescription);
    for (const type of BUSINESS_TYPES) {
      expect(getIndustryModule(type.id).operationName).not.toContain("모듈");
    }
  });

  it("starts each non-restaurant industry with its module products and material names", () => {
    for (const type of nonRestaurantTypes) {
      const definition = getBusinessType(type);
      const module = getIndustryModule(type);
      const started = startBusiness(type).state;
      if (!started) throw new Error(`${type} should start`);
      expect(started.businessType).toBe(type);
      expect(started.menus.map((menu) => menu.name)).toEqual(module.products.map((product) => product.name));
      expect(started.menus.map((menu) => menu.id)).toEqual(module.products.map((product) => product.id));
      expect(getModuleIngredientName(type, "rice")).toBe(module.ingredientNames.rice);
      expect(getModuleIngredientUnit(type, "rice")).toBe(module.ingredientUnits.rice);
      expect(getModuleSupplierName(type, "rice-mill")).toBe(module.supplierNames["rice-mill"]);
      expect(started.businessName).toBe(definition.defaultName);
      expect(started.districtId).toBe(definition.startingDistrictId);
      expect(estimateCustomerDemand(started)).toBeGreaterThan(0);
    }
  });

  it("runs one business day for every non-restaurant module with its own costs and products", () => {
    for (const type of nonRestaurantTypes) {
      const module = getIndustryModule(type);
      const started = startBusiness(type).state;
      if (!started) throw new Error(`${type} should start`);
      const next = runBusinessDay(started);
      const report = next.history[0];
      if (!report) throw new Error(`${type} should produce a report`);
      expect(next.day).toBe(2);
      expect(report.revenue).toBeGreaterThan(0);
      expect(report.menuSales.map((sale) => sale.menuName)).toEqual(module.products.map((product) => product.name));
      expect(report.menuSales.some((sale) => sale.sold > 0)).toBe(true);
      expect(report.utilities).toBe(Math.round(ECONOMY.dailyUtilities * module.utilitiesMultiplier));
      expect(Number.isFinite(next.cash)).toBe(true);
      expect(Number.isFinite(report.netProfit)).toBe(true);
      expect(next.cash).toBeCloseTo(started.cash + report.netCashFlow, 5);
      expect(next.reputation).toBeGreaterThanOrEqual(0);
      expect(next.reputation).toBeLessThanOrEqual(100);
      expect(next.competitorPrice).toBeGreaterThan(0);
      expect(report.brandReviewCount).toBeGreaterThanOrEqual(2);
    }
  });

  it("applies module capacity multipliers and keeps the module on a second branch", () => {
    for (const type of nonRestaurantTypes) {
      const module = getIndustryModule(type);
      const started = startBusiness(type).state;
      if (!started) throw new Error(`${type} should start`);
      expect(getServiceCapacity(started)).toBe(Math.round(60 * module.serviceCapacityMultiplier));
      expect(getKitchenCapacity(started)).toBe(Math.round(900 * module.kitchenCapacityMultiplier));
      expect(getSeatCapacity(started)).toBe(Math.round(70 * module.seatCapacityMultiplier));
    }
    const cafe = startBusiness("cafe").state;
    if (!cafe) throw new Error("cafe should start");
    const opened = openSecondBranch(cafe, "station");
    expect(opened.opened).toBe(true);
    expect(opened.state.secondBranch?.businessType).toBe("cafe");
    expect(opened.state.secondBranch?.menus.map((menu) => menu.name)).toEqual(
      getIndustryModule("cafe").products.map((product) => product.name),
    );
    expect(opened.state.secondBranch?.businessName).toBe(SECOND_STORE_POLICY.name);
    const next = runBusinessDay(opened.state);
    expect(next.history[0]?.branchResults[0]?.revenue).toBeGreaterThan(0);
  });
});

describe("common accounting, HR, and brand systems across industries", () => {
  it("summarizes revenue, costs, operating profit, and net profit for every industry", () => {
    for (const type of BUSINESS_TYPES) {
      const started = startBusiness(type.id).state;
      if (!started) throw new Error(`${type.id} should start`);
      const next = runBusinessDay(started);
      const report = next.history[0];
      if (!report) throw new Error(`${type.id} should report`);
      const summary = getAccountingSummary(report);
      const module = getIndustryModule(type.id);
      expect(module.revenueLabel.length).toBeGreaterThan(0);
      expect(module.materialCostLabel.length).toBeGreaterThan(0);
      expect(module.laborCostLabel.length).toBeGreaterThan(0);
      expect(summary.revenue).toBe(report.revenue);
      expect(summary.materialCost).toBeCloseTo(report.ingredientCost + report.expiredCost, 5);
      expect(summary.laborCost).toBe(report.wages);
      expect(summary.rent).toBe(report.rent);
      expect(summary.utilities).toBe(report.utilities);
      expect(summary.interestExpense).toBe(report.interestExpense);
      expect(summary.tax).toBe(report.tax);
      expect(summary.netProfit).toBeCloseTo(report.netProfit, 5);
      expect(summary.operatingProfit).toBeCloseTo(
        report.netProfit + report.interestExpense + report.tax,
        5,
      );
      expect(summary.operatingProfit).toBeCloseTo(
        report.revenue -
          report.ingredientCost -
          report.expiredCost -
          report.wages -
          report.rent -
          report.utilities +
          (report.royaltyIncome ?? 0),
        5,
      );
    }
    expect(getIndustryModule("cafe").revenueLabel).not.toBe(getIndustryModule("factory").revenueLabel);
    expect(getIndustryModule("hotel").materialCostLabel).not.toBe(
      getIndustryModule("restaurant").materialCostLabel,
    );
  });

  it("provides common staff metrics and industry-specific role names", () => {
    for (const type of BUSINESS_TYPES) {
      const started = startBusiness(type.id).state;
      if (!started) throw new Error(`${type.id} should start`);
      const summary = getStaffSummary(started);
      expect(summary.headcount).toBe(started.employees.length);
      expect(summary.headcount).toBeGreaterThan(0);
      expect(summary.totalDailyWage).toBe(
        started.employees.reduce((sum, employee) => sum + employee.dailyWage, 0),
      );
      expect(summary.averageSkill).toBe(50);
      expect(summary.averageSatisfaction).toBeCloseTo(70, 5);
      expect(summary.serviceCount + summary.kitchenCount).toBe(summary.headcount);
      expect(summary.kitchenCount).toBe(0);
      const serviceName = getStaffRoleName(type.id, "service");
      const kitchenName = getStaffRoleName(type.id, "kitchen");
      expect(serviceName.length).toBeGreaterThan(0);
      expect(kitchenName.length).toBeGreaterThan(0);
      expect(serviceName).not.toBe(kitchenName);
      const hired = hireEmployee(started, "kitchen");
      expect(hired.employee).not.toBeNull();
      if (!hired.employee) continue;
      expect(hired.employee.role).toBe("kitchen");
      const after = getStaffSummary(hired.state);
      expect(after.headcount).toBe(summary.headcount + 1);
      expect(after.kitchenCount).toBe(1);
      expect(after.serviceCount).toBe(summary.serviceCount);
      expect(after.totalDailyWage).toBe(summary.totalDailyWage + hired.employee.dailyWage);
    }
    expect(getStaffRoleName("cafe", "service")).toBe(getIndustryModule("cafe").staffRoleNames.service);
    expect(getStaffRoleName("cafe", "service")).not.toBe(getStaffRoleName("restaurant", "service"));
    expect(getStaffRoleName("hotel", "kitchen")).not.toBe(getStaffRoleName("restaurant", "kitchen"));
  });

  it("applies module grade names and review wording to the shared brand system", () => {
    for (const type of BUSINESS_TYPES) {
      const module = getIndustryModule(type.id);
      const started = startBusiness(type.id).state;
      if (!started) throw new Error(`${type.id} should start`);
      expect(module.gradeNames).toHaveLength(STORE_GRADES.length);
      const initialGrade = getStoreGrade(started);
      expect(initialGrade.name).toBe(module.gradeNames[initialGrade.level - 1]);
      const nextGrade = getNextStoreGrade(started);
      if (nextGrade) {
        expect(nextGrade.name).toBe(module.gradeNames[nextGrade.level - 1]);
      }
      expect(getStoreGrade({ ...started, reputation: 70 }).name).toBe(module.gradeNames[2]);
      expect(getStoreGrade({ ...started, reputation: 85 }).name).toBe(module.gradeNames[3]);
      expect(getNextStoreGrade({ ...started, reputation: 85 })).toBeNull();
      const next = runBusinessDay(started);
      const report = next.history[0];
      if (!report) throw new Error(`${type.id} should report`);
      expect(report.storeGrade).toBe(getStoreGrade({ ...started, reputation: report.reputationAfter }).name);
      expect(report.reviews.length).toBeGreaterThan(0);
      const allComments = [
        ...module.reviewComments.positive,
        ...module.reviewComments.neutral,
        ...module.reviewComments.negative,
      ];
      for (const review of report.reviews) {
        expect(review.comment.length).toBeGreaterThan(0);
        expect(allComments).toContain(review.comment);
      }
      expect(next.brandReviewCount).toBe(started.brandReviewCount + report.reviews.length);
      expect(next.brandRatingTotal).toBeCloseTo(
        started.brandRatingTotal + report.reviews.reduce((sum, review) => sum + review.rating, 0),
        5,
      );
    }
    expect(getIndustryModule("cafe").gradeNames[0]).not.toBe(getIndustryModule("restaurant").gradeNames[0]);
    expect(getIndustryModule("hotel").gradeNames[2]).toContain("호텔");
  });
});

describe("corporate acquisitions and subsidiaries", () => {
  it("validates headquarters, reputation, cash, and duplicate acquisitions", () => {
    const initial = createInitialState();
    expect(initial.acquisition.subsidiaries).toHaveLength(0);
    expect(initial.acquisition.totalInvested).toBe(0);
    expect(initial.acquisition.totalSubsidiaryProfit).toBe(0);
    const target = getAcquisitionTarget("cafe-chain");
    expect(target.requiredReputation).toBeLessThanOrEqual(initial.reputation);
    const noHeadquarters = acquireCompany(initial, target.id);
    expect(noHeadquarters.acquired).toBe(false);
    expect(noHeadquarters.reason).toContain("본사");
    const corporate = { ...initial, headquarters: { established: true, logisticsLevel: 0 } };
    expect(acquireCompany(corporate, "unknown").reason).toContain("찾을 수");
    const lowReputation = acquireCompany({ ...corporate, reputation: target.requiredReputation - 1 }, target.id);
    expect(lowReputation.acquired).toBe(false);
    expect(lowReputation.reason).toContain("평판");
    const lowCash = acquireCompany({ ...corporate, cash: target.askingPrice - 1 }, target.id);
    expect(lowCash.acquired).toBe(false);
    expect(lowCash.reason).toContain("자금");
    const bought = acquireCompany(corporate, target.id);
    expect(bought.acquired).toBe(true);
    expect(bought.subsidiary?.id).toBe(target.id);
    expect(bought.state.cash).toBe(corporate.cash - target.askingPrice);
    expect(bought.state.acquisition.subsidiaries).toHaveLength(1);
    expect(bought.state.acquisition.totalInvested).toBe(target.askingPrice);
    const again = acquireCompany(bought.state, target.id);
    expect(again.acquired).toBe(false);
    expect(again.reason).toContain("이미");
  });

  it("adds daily subsidiary profit to profit, tax, cash flow, and reports", () => {
    const target = getAcquisitionTarget("cafe-chain");
    const corporate = {
      ...createInitialState(),
      cash: 100_000,
      reputation: 60,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const bought = acquireCompany(corporate, target.id);
    expect(bought.acquired).toBe(true);
    const next = runBusinessDay(bought.state);
    const report = next.history[0];
    if (!report) throw new Error("daily report expected");
    const forecast = getSubsidiaryForecast(bought.state, target);
    expect(forecast.profit).toBeGreaterThan(target.baseDailyProfit);
    expect(report.subsidiaryIncome).toBe(forecast.profit);
    expect(report.subsidiaryResults).toEqual([
      {
        id: target.id,
        name: target.name,
        businessType: target.businessType,
        revenue: forecast.revenue,
        profit: forecast.profit,
      },
    ]);
    expect(next.acquisition.subsidiaries[0]?.lastProfit).toBe(forecast.profit);
    expect(next.acquisition.subsidiaries[0]?.totalProfit).toBe(forecast.profit);
    expect(next.acquisition.totalSubsidiaryProfit).toBe(forecast.profit);
    const accounting = getAccountingSummary(report);
    expect(accounting.subsidiaryIncome).toBe(report.subsidiaryIncome);
    expect(accounting.operatingProfit).toBeCloseTo(
      report.netProfit + report.interestExpense + report.tax,
      5,
    );
    const baseState = {
      ...bought.state,
      acquisition: {
        subsidiaries: [],
        totalInvested: bought.state.acquisition.totalInvested,
        totalSubsidiaryProfit: 0,
      },
    };
    const baseNext = runBusinessDay(baseState);
    const baseReport = baseNext.history[0];
    if (!baseReport) throw new Error("base report expected");
    const baseAccounting = getAccountingSummary(baseReport);
    expect(report.revenue).toBe(baseReport.revenue);
    expect(accounting.operatingProfit).toBeCloseTo(
      baseAccounting.operatingProfit + report.subsidiaryIncome,
      5,
    );
    expect(report.operatingCashFlow).toBeCloseTo(
      baseReport.operatingCashFlow + report.subsidiaryIncome - (report.tax - baseReport.tax),
      5,
    );
    expect(report.netProfit).toBeCloseTo(
      baseReport.netProfit + report.subsidiaryIncome * (1 - ECONOMY.taxRate),
      5,
    );
    expect(next.cash).toBeCloseTo(bought.state.cash + report.netCashFlow, 5);
  });

  it("scales subsidiary income with logistics and brand reputation", () => {
    const target = getAcquisitionTarget("mart-chain");
    const base = {
      ...createInitialState(),
      cash: 100_000,
      reputation: target.requiredReputation,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const upgraded = {
      ...base,
      reputation: target.requiredReputation + 10,
      headquarters: { established: true, logisticsLevel: 2 },
    };
    const baseForecast = getSubsidiaryForecast(base, target);
    const upgradedForecast = getSubsidiaryForecast(upgraded, target);
    expect(baseForecast.profit).toBe(target.baseDailyProfit);
    expect(baseForecast.revenue).toBe(target.baseDailyRevenue);
    expect(upgradedForecast.profit).toBe(
      Math.round(
        target.baseDailyProfit *
          (1 +
            2 * ACQUISITION_POLICY.synergyPerLogisticsLevel +
            10 * ACQUISITION_POLICY.synergyPerReputation),
      ),
    );
    expect(upgradedForecast.profit).toBeGreaterThan(baseForecast.profit);
    expect(upgradedForecast.revenue).toBeGreaterThan(baseForecast.revenue);
    const acquired = acquireCompany(upgraded, target.id);
    expect(acquired.acquired).toBe(true);
    const next = runBusinessDay(acquired.state);
    expect(next.history[0]?.subsidiaryIncome).toBe(upgradedForecast.profit);
  });

  it("combines multiple subsidiaries in one business day", () => {
    const corporate = {
      ...createInitialState(),
      cash: 200_000,
      reputation: 65,
      headquarters: { established: true, logisticsLevel: 1 },
    };
    const ids = ["cafe-chain", "convenience-chain", "mart-chain"];
    let state = corporate;
    for (const id of ids) {
      const result = acquireCompany(state, id);
      expect(result.acquired).toBe(true);
      state = result.state;
    }
    expect(state.acquisition.subsidiaries).toHaveLength(3);
    expect(state.acquisition.totalInvested).toBe(
      ACQUISITION_TARGETS.filter((target) => ids.includes(target.id)).reduce(
        (sum, target) => sum + target.askingPrice,
        0,
      ),
    );
    const next = runBusinessDay(state);
    const report = next.history[0];
    if (!report) throw new Error("daily report expected");
    const expected = ids.map((id) => getSubsidiaryForecast(state, getAcquisitionTarget(id)).profit);
    expect(report.subsidiaryResults.map((item) => item.id)).toEqual(ids);
    expect(report.subsidiaryIncome).toBe(expected.reduce((sum, value) => sum + value, 0));
    expect(next.acquisition.subsidiaries).toHaveLength(3);
    expect(next.acquisition.totalSubsidiaryProfit).toBe(report.subsidiaryIncome);
    expect(report.tax).toBeGreaterThan(0);
  });
});

describe("macro economy and regional markets", () => {
  it("tracks national macro indicators and applies consumer confidence to demand", () => {
    const state = createInitialState();
    expect(state.macro).toEqual({
      gdpGrowth: 2.2,
      inflationRate: 2,
      interestRate: 2.5,
      consumerConfidence: 100,
      unemploymentRate: 4,
      phase: "stable",
    });
    expect(getMacroDemandMultiplier(state.macro)).toBe(1);
    const boom = { ...state, macro: { ...state.macro, gdpGrowth: 6.5, consumerConfidence: 130 } };
    const bust = { ...state, macro: { ...state.macro, gdpGrowth: -2.5, consumerConfidence: 70 } };
    expect(getMacroDemandMultiplier(boom.macro)).toBeGreaterThan(1);
    expect(getMacroDemandMultiplier(bust.macro)).toBeLessThan(1);
    expect(estimateCustomerDemand(boom)).toBeGreaterThan(estimateCustomerDemand(state));
    expect(estimateCustomerDemand(bust)).toBeLessThan(estimateCustomerDemand(state));
    const later = calculateMacroEconomy(12);
    expect(later).not.toEqual(state.macro);
    expect(later.consumerConfidence).toBeGreaterThanOrEqual(70);
    expect(later.consumerConfidence).toBeLessThanOrEqual(130);
    expect(later.inflationRate).toBeGreaterThan(0);
    expect(["expansion", "stable", "slowdown", "recession"]).toContain(later.phase);
    const next = runBusinessDay(state);
    expect(next.macro).toEqual(calculateMacroEconomy(2));
  });

  it("requires headquarters, reputation, and cash to enter a regional or national market", () => {
    const initial = createInitialState();
    const target = MARKET_REGIONS[0];
    if (!target) throw new Error("market region expected");
    expect(initial.marketExpansion.regions).toHaveLength(MARKET_REGIONS.length);
    expect(initial.marketExpansion.regions.every((region) => !region.entered)).toBe(true);
    const noHq = enterRegionMarket(initial, target.id);
    expect(noHq.entered).toBe(false);
    expect(noHq.reason).toContain("본사");
    const corporate = {
      ...initial,
      cash: 200_000,
      reputation: 60,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const unknown = enterRegionMarket(corporate, "moon" as RegionId);
    expect(unknown.entered).toBe(false);
    expect(unknown.reason).toContain("알 수 없는");
    const lowRep = enterRegionMarket({ ...corporate, reputation: target.requiredReputation - 1 }, target.id);
    expect(lowRep.entered).toBe(false);
    expect(lowRep.reason).toContain("평판");
    const lowCash = enterRegionMarket({ ...corporate, cash: target.entryCost - 1 }, target.id);
    expect(lowCash.entered).toBe(false);
    expect(lowCash.reason).toContain("자금");
    const entered = enterRegionMarket(corporate, target.id);
    expect(entered.entered).toBe(true);
    expect(entered.state.cash).toBe(corporate.cash - target.entryCost);
    expect(entered.state.marketExpansion.totalInvested).toBe(target.entryCost);
    const current = entered.state.marketExpansion.regions.find((region) => region.regionId === target.id);
    expect(current?.entered).toBe(true);
    expect(current?.enteredOn).toBe(corporate.day);
    const again = enterRegionMarket(entered.state, target.id);
    expect(again.entered).toBe(false);
    expect(again.reason).toContain("이미");
  });

  it("adds daily regional market results to accounting, cash flow, and reports", () => {
    const target = MARKET_REGIONS.find((region) => region.id === "harbor");
    if (!target) throw new Error("harbor market expected");
    const corporate = {
      ...createInitialState(),
      cash: 200_000,
      reputation: 60,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const entered = enterRegionMarket(corporate, target.id);
    expect(entered.entered).toBe(true);
    const forecast = getRegionMarketForecast(entered.state, target);
    expect(forecast.revenue).toBeGreaterThan(0);
    expect(forecast.profit).toBeGreaterThan(0);
    const next = runBusinessDay(entered.state);
    const report = next.history[0];
    if (!report) throw new Error("daily report expected");
    expect(report.regionalIncome).toBe(forecast.profit);
    expect(report.regionalResults).toEqual([
      {
        regionId: target.id,
        name: target.name,
        country: target.country,
        revenue: forecast.revenue,
        tariff: forecast.tariff,
        profit: forecast.profit,
      },
    ]);
    const region = next.marketExpansion.regions.find((item) => item.regionId === target.id);
    expect(region?.lastRevenue).toBe(forecast.revenue);
    expect(region?.lastProfit).toBe(forecast.profit);
    expect(region?.totalProfit).toBe(forecast.profit);
    expect(next.marketExpansion.totalRegionalProfit).toBe(forecast.profit);
    const accounting = getAccountingSummary(report);
    expect(accounting.regionalIncome).toBe(report.regionalIncome);
    const baseState = {
      ...entered.state,
      marketExpansion: {
        ...entered.state.marketExpansion,
        regions: createInitialState().marketExpansion.regions,
        totalRegionalProfit: 0,
      },
    };
    const baseNext = runBusinessDay(baseState);
    const baseReport = baseNext.history[0];
    if (!baseReport) throw new Error("base report expected");
    const baseAccounting = getAccountingSummary(baseReport);
    expect(report.revenue).toBe(baseReport.revenue);
    expect(accounting.operatingProfit).toBeCloseTo(baseAccounting.operatingProfit + report.regionalIncome, 5);
    expect(report.operatingCashFlow).toBeCloseTo(
      baseReport.operatingCashFlow + report.regionalIncome - (report.tax - baseReport.tax),
      5,
    );
    expect(report.netProfit).toBeCloseTo(
      baseReport.netProfit + report.regionalIncome * (1 - ECONOMY.taxRate),
      5,
    );
    expect(next.cash).toBeCloseTo(entered.state.cash + report.netCashFlow, 5);
  });

  it("scales regional profit with macro conditions, logistics, and foreign tariffs", () => {
    const domestic = MARKET_REGIONS.find((region) => region.id === "central");
    const foreign = MARKET_REGIONS.find((region) => region.id === "solaria");
    if (!domestic || !foreign) throw new Error("market regions expected");
    const base = {
      ...createInitialState(),
      cash: 200_000,
      reputation: 75,
      headquarters: { established: true, logisticsLevel: 0 },
    };
    const expandedHq = {
      ...base,
      headquarters: { established: true, logisticsLevel: 2 },
    };
    expect(getRegionMarketForecast(expandedHq, domestic).profit).toBeGreaterThan(
      getRegionMarketForecast(base, domestic).profit,
    );
    const boom = { ...base, macro: { ...base.macro, gdpGrowth: 6.5, consumerConfidence: 130 } };
    const bust = { ...base, macro: { ...base.macro, gdpGrowth: -2.5, consumerConfidence: 70 } };
    expect(getRegionMarketForecast(boom, domestic).revenue).toBeGreaterThan(
      getRegionMarketForecast(base, domestic).revenue,
    );
    expect(getRegionMarketForecast(bust, domestic).revenue).toBeLessThan(
      getRegionMarketForecast(base, domestic).revenue,
    );
    expect(getRegionMarketForecast(base, domestic).tariff).toBe(0);
    expect(getRegionMarketForecast(base, foreign).tariff).toBeGreaterThan(0);
    expect(getRegionMarketForecast(base, foreign).profit).toBeGreaterThan(0);
    let state = base;
    for (const region of [domestic, foreign]) {
      const result = enterRegionMarket(state, region.id);
      expect(result.entered).toBe(true);
      state = result.state;
    }
    expect(state.marketExpansion.totalInvested).toBe(domestic.entryCost + foreign.entryCost);
    const next = runBusinessDay(state);
    const report = next.history[0];
    if (!report) throw new Error("daily report expected");
    const expected = [domestic, foreign].map((region) => getRegionMarketForecast(state, region).profit);
    expect(report.regionalResults.map((item) => item.regionId)).toEqual([domestic.id, foreign.id]);
    expect(report.regionalIncome).toBeCloseTo(
      expected.reduce((sum, value) => sum + value, 0),
      5,
    );
    expect(next.marketExpansion.totalRegionalProfit).toBeCloseTo(report.regionalIncome, 5);
    expect(report.tax).toBeGreaterThan(0);
    expect(MARKET_POLICY.logisticsBonusPerLevel).toBeGreaterThan(0);
  });
});

describe("macroeconomic effects on costs and interest", () => {
  it("keeps baseline multipliers neutral and applies inflation to supplier quotes", () => {
    const initial = createInitialState();
    expect(getInflationPriceMultiplier(initial.macro)).toBe(1);
    expect(getInterestRateMultiplier(initial.macro)).toBe(1);
    expect(getLaborCostMultiplier(initial.macro)).toBe(1);
    expect(getLoanDailyInterestRate(initial)).toBe(FINANCE_POLICY.dailyInterestRate);
    const lowInflation = { ...initial.macro, inflationRate: 0.5 };
    const highInflation = { ...initial.macro, inflationRate: 5 };
    const baselineQuote = calculateSupplierPriceMultiplier(0, 2, { ...initial.macro, inflationRate: 2 });
    const lowQuote = calculateSupplierPriceMultiplier(0, 2, lowInflation);
    const highQuote = calculateSupplierPriceMultiplier(0, 2, highInflation);
    expect(highQuote).toBeGreaterThan(baselineQuote);
    expect(baselineQuote).toBeGreaterThan(lowQuote);
    expect(highQuote).toBeLessThanOrEqual(1.26);
    expect(getInflationPriceMultiplier(highInflation)).toBeGreaterThan(1);
    expect(getInflationPriceMultiplier(lowInflation)).toBeLessThan(1);
    const next = runBusinessDay({ ...initial, menus: [] });
    const dayTwoMacro = calculateMacroEconomy(2);
    expect(dayTwoMacro.inflationRate).not.toBe(initial.macro.inflationRate);
    expect(next.macro.inflationRate).toBe(dayTwoMacro.inflationRate);
    next.suppliers.forEach((supplier, index) => {
      const definition = SUPPLIERS.find((item) => item.id === supplier.supplierId);
      if (!definition) throw new Error("supplier definition expected");
      expect(supplier.priceMultiplier).toBe(calculateSupplierPriceMultiplier(index, 2, dayTwoMacro));
      expect(supplier.unitPrice).toBeCloseTo(
        Math.round(definition.unitPrice * supplier.priceMultiplier * 100) / 100,
        5,
      );
    });
    expect(MACRO_POLICY.inflationPriceSensitivity).toBeGreaterThan(0);
  });

  it("adjusts daily interest and newly issued loan rates with the policy rate", () => {
    const initial = createInitialState();
    const loaned = takeLoan(initial, 2000);
    expect(loaned.taken).toBe(true);
    expect(loaned.state.finance.loan?.dailyInterestRate).toBe(FINANCE_POLICY.dailyInterestRate);
    const baseReport = runBusinessDay(loaned.state).history[0];
    if (!baseReport) throw new Error("base report expected");
    expect(baseReport.interestExpense).toBe(6);
    const highPolicy = { ...initial, macro: { ...initial.macro, interestRate: 5 } };
    const lowPolicy = { ...initial, macro: { ...initial.macro, interestRate: 1 } };
    expect(getInterestRateMultiplier(highPolicy.macro)).toBeGreaterThan(1);
    expect(getInterestRateMultiplier(lowPolicy.macro)).toBeLessThan(1);
    const highLoaned = takeLoan(highPolicy, 2000);
    const lowLoaned = takeLoan(lowPolicy, 2000);
    expect(highLoaned.taken && lowLoaned.taken).toBe(true);
    if (!highLoaned.state.finance.loan || !lowLoaned.state.finance.loan) {
      throw new Error("expected loans");
    }
    expect(highLoaned.state.finance.loan.dailyInterestRate).toBe(getLoanDailyInterestRate(highPolicy));
    expect(highLoaned.state.finance.loan.dailyInterestRate).toBeGreaterThan(FINANCE_POLICY.dailyInterestRate);
    expect(lowLoaned.state.finance.loan.dailyInterestRate).toBeLessThan(FINANCE_POLICY.dailyInterestRate);
    const highReport = runBusinessDay(highLoaned.state).history[0];
    const lowReport = runBusinessDay(lowLoaned.state).history[0];
    if (!highReport || !lowReport) throw new Error("loan reports expected");
    expect(highReport.interestExpense).toBe(
      Math.round(2000 * getLoanDailyInterestRate(highPolicy) * 100) / 100,
    );
    expect(lowReport.interestExpense).toBe(
      Math.round(2000 * getLoanDailyInterestRate(lowPolicy) * 100) / 100,
    );
    expect(highReport.interestExpense).toBeGreaterThan(baseReport.interestExpense);
    expect(lowReport.interestExpense).toBeLessThan(baseReport.interestExpense);
    expect(highReport.netProfit).toBeLessThan(baseReport.netProfit);
    expect(lowReport.netProfit).toBeGreaterThan(baseReport.netProfit);
    expect(highReport.cashAfter).toBeCloseTo(highLoaned.state.cash + highReport.netCashFlow, 5);
  });

  it("adjusts payroll and staff summary with the unemployment rate", () => {
    const initial = createInitialState();
    const baseReport = runBusinessDay({ ...initial, menus: [] }).history[0];
    if (!baseReport) throw new Error("base report expected");
    expect(baseReport.wages).toBe(ECONOMY.startingStaff * getStaffRole("service").baseWage);
    const tight = { ...initial, macro: { ...initial.macro, unemploymentRate: 2.5 } };
    const slack = { ...initial, macro: { ...initial.macro, unemploymentRate: 7 } };
    expect(getLaborCostMultiplier(tight.macro)).toBeGreaterThan(1);
    expect(getLaborCostMultiplier(slack.macro)).toBeLessThan(1);
    expect(getStaffSummary(tight).totalDailyWage).toBeGreaterThan(getStaffSummary(initial).totalDailyWage);
    expect(getStaffSummary(slack).totalDailyWage).toBeLessThan(getStaffSummary(initial).totalDailyWage);
    const tightReport = runBusinessDay({ ...tight, menus: [] }).history[0];
    const slackReport = runBusinessDay({ ...slack, menus: [] }).history[0];
    if (!tightReport || !slackReport) throw new Error("wage reports expected");
    expect(tightReport.wages).toBe(
      Math.round(230 * getLaborCostMultiplier(tight.macro) * 100) / 100,
    );
    expect(slackReport.wages).toBe(
      Math.round(230 * getLaborCostMultiplier(slack.macro) * 100) / 100,
    );
    expect(tightReport.wages).toBeGreaterThan(baseReport.wages);
    expect(slackReport.wages).toBeLessThan(baseReport.wages);
    expect(tightReport.netProfit).toBeLessThan(baseReport.netProfit);
    expect(slackReport.netProfit).toBeGreaterThan(baseReport.netProfit);
    const managed = hireManager(tight).state;
    const managedReport = runBusinessDay({ ...managed, menus: [] }).history[0];
    if (!managedReport) throw new Error("manager report expected");
    expect(managedReport.wages).toBe(
      Math.round(
        (230 + MANAGER_POLICY.dailyWage) * getLaborCostMultiplier(tight.macro) * 100,
      ) / 100,
    );
  });
});
