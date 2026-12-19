import { describe, expect, it } from "vitest";
import { DEFAULT_SCREEN, SCREEN_TABS, getScreenForTargetId, resolveInitialScreen } from "../src/uiScreens";

describe("screen navigation", () => {
  it("defines seven screens with unique ids and panel ids", () => {
    expect(SCREEN_TABS.map((tab) => tab.id)).toEqual(["today", "store", "goal", "ops", "finance", "expand", "report"]);
    expect(new Set(SCREEN_TABS.map((tab) => tab.panelId)).size).toBe(SCREEN_TABS.length);
    for (const tab of SCREEN_TABS) {
      expect(getScreenForTargetId(tab.panelId)).toBe(tab.id);
      expect(resolveInitialScreen(`#${tab.panelId}`)).toBe(tab.id);
    }
  });

  it("maps checklist, recovery, and panel targets to the screen that holds them", () => {
    expect(getScreenForTargetId("menuList")).toBe("ops");
    expect(getScreenForTargetId("ingredientList")).toBe("ops");
    expect(getScreenForTargetId("discountExpiring")).toBe("ops");
    expect(getScreenForTargetId("cleanStore")).toBe("ops");
    expect(getScreenForTargetId("staffList")).toBe("ops");
    expect(getScreenForTargetId("managerPanel")).toBe("ops");
    expect(getScreenForTargetId("financePanel")).toBe("finance");
    expect(getScreenForTargetId("reportList")).toBe("report");
    expect(getScreenForTargetId("branchPanel")).toBe("expand");
    expect(getScreenForTargetId("regionPanel")).toBe("expand");
  });

  it("falls back to today for missing or unknown hashes", () => {
    expect(DEFAULT_SCREEN).toBe("today");
    expect(resolveInitialScreen("")).toBe("today");
    expect(resolveInitialScreen("#missing")).toBe("today");
    expect(resolveInitialScreen("#%E0%A4%A")).toBe("today");
  });
});
