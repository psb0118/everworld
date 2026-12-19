export const SCREEN_TABS = [
  { id: "today", label: "오늘 할 일", panelId: "todayScreen" },
  { id: "store", label: "매장", panelId: "storeScreen" },
  { id: "goal", label: "목표", panelId: "goalScreen" },
  { id: "ops", label: "운영", panelId: "opsScreen" },
  { id: "finance", label: "자금", panelId: "financeScreen" },
  { id: "expand", label: "확장", panelId: "expandScreen" },
  { id: "report", label: "기록", panelId: "reportScreen" },
] as const;

export type ScreenId = (typeof SCREEN_TABS)[number]["id"];
export const DEFAULT_SCREEN: ScreenId = "today";

const TARGET_SCREENS: Record<string, ScreenId> = {
  todayScreen: "today",
  introTitle: "today",
  todoSection: "today",
  todoChecklist: "today",
  riskSection: "today",
  riskPanelBody: "today",
  storeScreen: "store",
  sceneSection: "store",
  storeScene: "store",
  brandSection: "store",
  goalScreen: "goal",
  goalSection: "goal",
  opsScreen: "ops",
  opsSection: "ops",
  storeTabs: "ops",
  menuList: "ops",
  ingredientList: "ops",
  discountExpiring: "ops",
  cleanStore: "ops",
  staffList: "ops",
  managerPanel: "ops",
  facilityList: "ops",
  supplierList: "ops",
  openBusiness: "ops",
  marketSection: "ops",
  districtList: "ops",
  financeScreen: "finance",
  financeSection: "finance",
  financePanel: "finance",
  expandScreen: "expand",
  branchSection: "expand",
  branchPanel: "expand",
  hqSection: "expand",
  hqPanel: "expand",
  franchiseSection: "expand",
  franchisePanel: "expand",
  acquisitionSection: "expand",
  acquisitionPanel: "expand",
  regionSection: "expand",
  regionPanel: "expand",
  reportScreen: "report",
  reportSection: "report",
  reportList: "report",
};

export function getScreenForTargetId(id: string): ScreenId | null {
  return TARGET_SCREENS[id] ?? null;
}

function normalizeHash(hash: string): string {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function resolveInitialScreen(hash: string): ScreenId {
  return getScreenForTargetId(normalizeHash(hash)) ?? DEFAULT_SCREEN;
}
