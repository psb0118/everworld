export type IngredientId = "rice" | "pork" | "vegetables" | "tofu";
export type SupplierId = "rice-mill" | "butcher" | "farm" | "tofu-maker";
export type StaffRole = "service" | "kitchen";

export interface StaffRoleDefinition {
  id: StaffRole;
  name: string;
  baseWage: number;
  hiringCost: number;
  capacityPerDay: number;
  minWage: number;
  maxWage: number;
}

export interface Employee {
  id: string;
  name: string;
  role: StaffRole;
  skill: number;
  dailyWage: number;
  satisfaction: number;
}

export type DistrictId = "alley" | "station" | "university" | "downtown";

export interface DistrictDefinition {
  id: DistrictId;
  name: string;
  description: string;
  footTraffic: number;
  spendingPower: number;
  competition: number;
  dailyRent: number;
}

export type BusinessTypeId = "restaurant" | "cafe" | "convenience" | "mart" | "hotel" | "factory";

export interface BusinessTypeDefinition {
  id: BusinessTypeId;
  name: string;
  tagline: string;
  description: string;
  defaultName: string;
  startingCash: number;
  startingReputation: number;
  startingDistrictId: DistrictId;
  highlights: string[];
  playable: boolean;
}

export interface IndustryProductTemplate {
  id: string;
  name: string;
  description: string;
  price: number;
  popularity: number;
  cookMinutes: number;
  recipe: RecipeRequirement[];
}

export interface IndustryModuleDefinition {
  businessType: BusinessTypeId;
  operationName: string;
  summary: string;
  demandMultiplier: number;
  competitorPriceMultiplier: number;
  utilitiesMultiplier: number;
  serviceCapacityMultiplier: number;
  kitchenCapacityMultiplier: number;
  seatCapacityMultiplier: number;
  prepLabel: string;
  productUnitLabel: string;
  productManagementLabel: string;
  productDevelopLabel: string;
  ingredientSectionLabel: string;
  competitorLabel: string;
  competitorUnit: string;
  demandLabel: string;
  customerLabel: string;
  customerUnit: string;
  introTitle: string;
  introDescription: string;
  seatLabel: string;
  kitchenLabel: string;
  interiorLabel: string;
  revenueLabel: string;
  materialCostLabel: string;
  laborCostLabel: string;
  staffRoleNames: Record<StaffRole, string>;
  gradeNames: readonly string[];
  reviewComments: {
    positive: readonly string[];
    neutral: readonly string[];
    negative: readonly string[];
  };
  ingredientNames: Record<IngredientId, string>;
  ingredientUnits: Record<IngredientId, string>;
  supplierNames: Record<SupplierId, string>;
  products: readonly IndustryProductTemplate[];
}

export interface AccountingSummary {
  revenue: number;
  materialCost: number;
  laborCost: number;
  rent: number;
  utilities: number;
  subsidiaryIncome: number;
  regionalIncome: number;
  operatingProfit: number;
  interestExpense: number;
  tax: number;
  netProfit: number;
}

export interface StaffSummary {
  headcount: number;
  totalDailyWage: number;
  averageSkill: number;
  averageSatisfaction: number;
  serviceCount: number;
  kitchenCount: number;
}

export interface IngredientDefinition {
  id: IngredientId;
  name: string;
  unit: string;
  unitCost: number;
  startingStock: number;
  capacity: number;
  shelfLifeDays: number;
  supplierId: SupplierId;
}

export interface IngredientStock {
  id: IngredientId;
  quantity: number;
}

export interface IngredientBatch {
  id: string;
  ingredientId: IngredientId;
  quantity: number;
  purchasedOn: number;
  expiresOn: number;
}

export interface RecipeRequirement {
  ingredientId: IngredientId;
  quantity: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  popularity: number;
  cookMinutes: number;
  recipe: RecipeRequirement[];
}

export interface SupplierDefinition {
  id: SupplierId;
  name: string;
  ingredientId: IngredientId;
  unitPrice: number;
  deliveryDays: number;
  reliability: number;
}

export interface SupplierState {
  supplierId: SupplierId;
  unitPrice: number;
  priceMultiplier: number;
  reliability: number;
}

export interface SupplierOrder {
  id: string;
  supplierId: SupplierId;
  ingredientId: IngredientId;
  quantity: number;
  unitPrice: number;
  totalCost: number;
  orderedOn: number;
  baseArrivesOn: number;
  delayDays: number;
  arrivesOn: number;
  status: "pending" | "delivered";
}

export interface DeliveryRecord {
  orderId: string;
  supplierName: string;
  ingredientId: IngredientId;
  quantity: number;
  delayDays: number;
}

export interface AutoOrderRecord {
  orderId: string;
  supplierName: string;
  ingredientId: IngredientId;
  quantity: number;
  arrivesOn: number;
  delayDays: number;
}

export interface AutoOrderRule {
  ingredientId: IngredientId;
  enabled: boolean;
  reorderPoint: number;
  orderQuantity: number;
}

export interface StoreSettingsSnapshot {
  day: number;
  menuPrices: Record<string, number>;
  discountExpiring: boolean;
  emergencyMenuAdjust: boolean;
  autoOrderRules: AutoOrderRule[];
}

export interface RecommendedOrder {
  ingredientId: IngredientId;
  quantity: number;
  estimatedCost: number;
  dailyNeed: number;
  currentStock: number;
  incoming: number;
}

export interface PlacedRecommendedOrder {
  ingredientId: IngredientId;
  quantity: number;
  cost: number;
}

export interface RecommendedOrderPlacement {
  state: BusinessState;
  orders: PlacedRecommendedOrder[];
  totalCost: number;
  skipped: IngredientId[];
  reason?: string;
}

export type AutoOrderPresetId = "frugal" | "balanced" | "generous";

export interface AutoOrderPreset {
  id: AutoOrderPresetId;
  name: string;
  description: string;
  reorderShare: number;
  orderShare: number;
}

export interface MenuDraft {
  name: string;
  price: number;
  recipe: RecipeRequirement[];
}

export interface MenuSale {
  menuId: string;
  menuName: string;
  wanted: number;
  sold: number;
  revenue: number;
  ingredientCost: number;
  unitPrice: number;
  discountAmount: number;
}

export interface CustomerReview {
  author: string;
  rating: number;
  comment: string;
}

export interface BranchResult {
  branchId: string;
  branchName: string;
  districtId: DistrictId;
  districtName: string;
  customersServed: number;
  revenue: number;
  ingredientCost: number;
  wages: number;
  rent: number;
  utilities: number;
  tax: number;
  netProfit: number;
}

export interface DailyReport {
  day: number;
  customersWanted: number;
  customersServed: number;
  revenue: number;
  ingredientCost: number;
  wages: number;
  managerActions: string[];
  rent: number;
  utilities: number;
  tax: number;
  interestExpense: number;
  operatingCashFlow: number;
  loanRepayment: number;
  netCashFlow: number;
  netProfit: number;
  cashAfter: number;
  reputationAfter: number;
  storeGrade: string;
  brandReviewCount: number;
  brandAverageRating: number;
  hygieneAfter: number;
  serviceScore: number;
  waitMinutes: number;
  reviewRating: number;
  reviews: CustomerReview[];
  ingredientStocksAfter: IngredientStock[];
  expiredIngredients: IngredientStock[];
  expiredCost: number;
  discountAmount: number;
  adjustedSales: number;
  kitchenMinutesUsed: number;
  kitchenMinutesCapacity: number;
  kitchenLimited: boolean;
  deliveredOrders: DeliveryRecord[];
  autoOrders: AutoOrderRecord[];
  menuSales: MenuSale[];
  branchResults: BranchResult[];
  royaltyIncome: number;
  franchiseResults: FranchiseResult[];
  subsidiaryIncome: number;
  subsidiaryResults: SubsidiaryResult[];
  regionalIncome: number;
  regionalResults: RegionalMarketResult[];
}

export interface BusinessState {
  businessName: string;
  businessType: BusinessTypeId;
  day: number;
  cash: number;
  cashShortageDays: number;
  closedOn: number | null;
  totalRevenue: number;
  totalNetProfit: number;
  reputation: number;
  brandReviewCount: number;
  brandRatingTotal: number;
  hygiene: number;
  districtId: DistrictId;
  staff: number;
  employees: Employee[];
  headquarters: HeadquartersState;
  franchise: FranchiseState;
  finance: FinanceState;
  acquisition: AcquisitionState;
  macro: MacroEconomyState;
  marketExpansion: MarketExpansionState;
  manager: Manager | null;
  autoManage: boolean;
  competitorPrice: number;
  economyIndex: number;
  ingredients: IngredientStock[];
  ingredientBatches: IngredientBatch[];
  supplierOrders: SupplierOrder[];
  autoOrderRules: AutoOrderRule[];
  suppliers: SupplierState[];
  kitchenLevel: number;
  seatLevel: number;
  interiorLevel: number;
  discountExpiring: boolean;
  emergencyMenuAdjust: boolean;
  menus: MenuItem[];
  history: DailyReport[];
  yesterdaySettings: StoreSettingsSnapshot | null;
  secondBranch: BusinessState | null;
}

export interface PurchaseResult {
  state: BusinessState;
  purchased: number;
  cost: number;
}

export interface KitchenEquipment {
  level: number;
  name: string;
  capacityMinutes: number;
  upgradeCost: number;
}

export interface SeatUpgrade {
  level: number;
  name: string;
  seats: number;
  upgradeCost: number;
}

export interface InteriorUpgrade {
  level: number;
  name: string;
  demandBonus: number;
  reviewBonus: number;
  upgradeCost: number;
}

export interface StoreGrade {
  level: number;
  name: string;
  minReputation: number;
  demandBonus: number;
  reviewBonus: number;
}

export interface Manager {
  name: string;
  dailyWage: number;
  hiredOn: number;
}

export interface HeadquartersState {
  established: boolean;
  logisticsLevel: number;
}

export interface LogisticsLevel {
  level: number;
  name: string;
  upgradeCost: number;
  purchaseDiscount: number;
  capacityBonus: number;
  deliverySpeedup: number;
  description: string;
}

export interface FranchiseeState {
  id: string;
  name: string;
  districtId: DistrictId;
  joinedOn: number;
  satisfaction: number;
  totalRoyalties: number;
  lastRoyalty: number;
}

export interface FranchiseState {
  established: boolean;
  royaltyRate: number;
  franchisees: FranchiseeState[];
  totalRoyalties: number;
  totalFees: number;
  totalRecruitingCosts: number;
}

export interface FranchiseResult {
  franchiseeId: string;
  name: string;
  districtId: DistrictId;
  districtName: string;
  revenue: number;
  royalty: number;
  satisfactionAfter: number;
  left: boolean;
}

export interface LoanState {
  principal: number;
  dailyInterestRate: number;
  borrowedOn: number;
}

export interface FinanceState {
  loan: LoanState | null;
  autoRepay: boolean;
  totalBorrowed: number;
  totalRepaid: number;
  totalInterestPaid: number;
  totalTaxPaid: number;
}

export interface AcquisitionTargetDefinition {
  id: string;
  name: string;
  businessType: BusinessTypeId;
  description: string;
  askingPrice: number;
  baseDailyRevenue: number;
  baseDailyProfit: number;
  requiredReputation: number;
}

export interface SubsidiaryState {
  id: string;
  name: string;
  businessType: BusinessTypeId;
  acquiredOn: number;
  purchasePrice: number;
  lastProfit: number;
  totalProfit: number;
}

export interface AcquisitionState {
  subsidiaries: SubsidiaryState[];
  totalInvested: number;
  totalSubsidiaryProfit: number;
}

export interface SubsidiaryResult {
  id: string;
  name: string;
  businessType: BusinessTypeId;
  revenue: number;
  profit: number;
}

export type MacroPhase = "expansion" | "stable" | "slowdown" | "recession";

export interface MacroEconomyState {
  gdpGrowth: number;
  inflationRate: number;
  interestRate: number;
  consumerConfidence: number;
  unemploymentRate: number;
  phase: MacroPhase;
}

export type RegionId = "central" | "harbor" | "industrial" | "novaland" | "solaria";

export interface RegionMarketDefinition {
  id: RegionId;
  name: string;
  country: string;
  domestic: boolean;
  description: string;
  entryCost: number;
  baseDailyRevenue: number;
  costRate: number;
  tariffRate: number;
  requiredReputation: number;
  gdpSensitivity: number;
  confidenceSensitivity: number;
}

export interface RegionalMarketResult {
  regionId: RegionId;
  name: string;
  country: string;
  revenue: number;
  tariff: number;
  profit: number;
}

export interface RegionalMarketState {
  regionId: RegionId;
  entered: boolean;
  enteredOn: number | null;
  lastRevenue: number;
  lastProfit: number;
  totalRevenue: number;
  totalProfit: number;
}

export interface MarketExpansionState {
  regions: RegionalMarketState[];
  totalInvested: number;
  totalRegionalProfit: number;
}

export type FinancialRiskLevel = "healthy" | "caution" | "warning" | "critical" | "closed";

export interface FinancialHealth {
  level: FinancialRiskLevel;
  label: string;
  message: string;
  cash: number;
  dailyFixedCost: number;
  fixedCostCoverageDays: number;
  negativeCashDays: number;
  remainingNegativeDays: number;
}

export interface RecoveryTip {
  id: string;
  title: string;
  detail: string;
  targetId?: string;
  actionLabel?: string;
}

export interface GoalProgress {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
  percent: number;
  valueLabel: string;
}

export const ECONOMY = {
  startingCash: 18_000,
  startingStaff: 2,
  baseCustomers: 58,
  customersPerStaff: 30,
  wagePerStaff: 115,
  dailyRent: 180,
  dailyUtilities: 55,
  minimumPrice: 6,
  maximumPrice: 30,
  hiringCost: 250,
  taxRate: 0.08,
  purchaseBatch: 20,
} as const;

export const BUSINESS_TYPES: readonly BusinessTypeDefinition[] = [
  {
    id: "restaurant",
    name: "음식점",
    tagline: "메뉴·재료·주방을 직접 운영하는 기본 업종",
    description: "메뉴 가격과 재료, 직원, 시설, 상권을 관리하며 단골 식당을 키워.",
    defaultName: "우리 식당",
    startingCash: ECONOMY.startingCash,
    startingReputation: 50,
    startingDistrictId: "station",
    highlights: ["메뉴 개발", "식재료·주방 관리", "상권·시설 투자"],
    playable: true,
  },
  {
    id: "cafe",
    name: "카페",
    tagline: "커피와 디저트를 파는 감성 매장",
    description: "대학가에서 음료와 디저트를 팔며 젊은 손님을 모아.",
    defaultName: "우리 카페",
    startingCash: 20_000,
    startingReputation: 50,
    startingDistrictId: "university",
    highlights: ["음료 메뉴", "디저트 진열", "테이크아웃"],
    playable: true,
  },
  {
    id: "convenience",
    name: "편의점",
    tagline: "24시간 생활 밀착형 매장",
    description: "역세권에서 간편식과 생필품을 빠르게 회전시키는 매장을 운영해.",
    defaultName: "우리 편의점",
    startingCash: 20_000,
    startingReputation: 48,
    startingDistrictId: "station",
    highlights: ["간편식·생필품", "높은 회전율", "24시간 운영"],
    playable: true,
  },
  {
    id: "mart",
    name: "마트",
    tagline: "신선 식품과 생활용품을 함께 파는 동네 마트",
    description: "골목 상권에서 신선 식품과 생활용품을 넓은 진열대로 판매해.",
    defaultName: "우리 마트",
    startingCash: 18_000,
    startingReputation: 46,
    startingDistrictId: "alley",
    highlights: ["신선 식품", "생활용품", "넓은 진열대"],
    playable: true,
  },
  {
    id: "hotel",
    name: "호텔",
    tagline: "객실과 서비스를 제공하는 숙박 업종",
    description: "번화가에서 객실 예약과 서비스 품질을 관리하며 숙박 매출을 만들어.",
    defaultName: "우리 호텔",
    startingCash: 28_000,
    startingReputation: 56,
    startingDistrictId: "downtown",
    highlights: ["객실 예약", "서비스 품질", "시설 투자"],
    playable: true,
  },
  {
    id: "factory",
    name: "공장",
    tagline: "원자재를 사서 제품을 만들어 납품하는 제조 업종",
    description: "원자재 구매와 생산 설비, 납품 계약을 관리하며 제조 이익을 만들어.",
    defaultName: "우리 공장",
    startingCash: 19_000,
    startingReputation: 44,
    startingDistrictId: "alley",
    highlights: ["원자재 조달", "생산 설비", "납품 계약"],
    playable: true,
  },
];

export const MENU_DEVELOPMENT = {
  cost: 600,
  maxMenus: 6,
  maxRecipeQuantity: 2,
  nameMaxLength: 16,
} as const;

export const EXPIRY_POLICY = {
  discountRate: 0.25,
  soonDays: 1,
} as const;

export const KITCHEN_EQUIPMENT: readonly KitchenEquipment[] = [
  { level: 1, name: "기본 주방", capacityMinutes: 900, upgradeCost: 0 },
  { level: 2, name: "강화 주방", capacityMinutes: 1_260, upgradeCost: 1_200 },
  { level: 3, name: "자동화 주방", capacityMinutes: 1_800, upgradeCost: 2_500 },
] as const;

export const SEAT_UPGRADES: readonly SeatUpgrade[] = [
  { level: 1, name: "기본 좌석", seats: 14, upgradeCost: 0 },
  { level: 2, name: "확장 좌석", seats: 22, upgradeCost: 900 },
  { level: 3, name: "대형 좌석", seats: 34, upgradeCost: 1_800 },
] as const;

export const SEAT_POLICY = {
  turnsPerDay: 5,
} as const;

export const INTERIOR_UPGRADES: readonly InteriorUpgrade[] = [
  { level: 1, name: "기본 인테리어", demandBonus: 0, reviewBonus: 0, upgradeCost: 0 },
  { level: 2, name: "아늑한 인테리어", demandBonus: 0.08, reviewBonus: 0.3, upgradeCost: 700 },
  { level: 3, name: "프리미엄 인테리어", demandBonus: 0.15, reviewBonus: 0.6, upgradeCost: 1_600 },
] as const;

export const STORE_GRADES: readonly StoreGrade[] = [
  { level: 1, name: "동네 식당", minReputation: 0, demandBonus: 0, reviewBonus: 0 },
  { level: 2, name: "인기 식당", minReputation: 55, demandBonus: 0.04, reviewBonus: 0.1 },
  { level: 3, name: "명소 식당", minReputation: 70, demandBonus: 0.08, reviewBonus: 0.2 },
  { level: 4, name: "대표 브랜드", minReputation: 85, demandBonus: 0.12, reviewBonus: 0.3 },
] as const;

export const MANAGER_POLICY = {
  name: "한지훈",
  hiringCost: 600,
  dailyWage: 200,
  autoCleanThreshold: 65,
} as const;

export const SECOND_STORE_POLICY = {
  name: "우리 2호점",
  openingCost: 4_000,
} as const;

export const HEADQUARTERS_POLICY = {
  openingCost: 2_500,
} as const;

export const LOGISTICS_LEVELS: readonly LogisticsLevel[] = [
  {
    level: 0,
    name: "물류 미구축",
    upgradeCost: 0,
    purchaseDiscount: 0,
    capacityBonus: 0,
    deliverySpeedup: 0,
    description: "본사는 세웠지만 아직 물류 투자가 없어.",
  },
  {
    level: 1,
    name: "공동 구매",
    upgradeCost: 1_200,
    purchaseDiscount: 0.1,
    capacityBonus: 0.2,
    deliverySpeedup: 0,
    description: "두 매장의 재료를 함께 구매해 구매 비용이 10% 줄고 창고 한도가 20% 늘어.",
  },
  {
    level: 2,
    name: "중앙 물류센터",
    upgradeCost: 2_000,
    purchaseDiscount: 0.15,
    capacityBonus: 0.35,
    deliverySpeedup: 1,
    description: "구매 비용이 15% 줄고 창고 한도가 35% 늘며, 모든 공급업체 납품이 하루 빨라져.",
  },
] as const;

export const FRANCHISE_POLICY = {
  openingCost: 3_000,
  recruitingCost: 300,
  franchiseFee: 1_200,
  baseDailyRevenue: 700,
  defaultRoyaltyRate: 0.08,
  minRoyaltyRate: 0.03,
  maxRoyaltyRate: 0.15,
  maxFranchisees: 4,
  minReputation: 50,
  startingSatisfaction: 70,
  leaveThreshold: 30,
  dailySatisfactionBase: -0.5,
  logisticsSupportPerLevel: 0.4,
  royaltySensitivity: 40,
} as const;

export const FINANCE_POLICY = {
  minLoan: 500,
  baseCreditLimit: 3_000,
  creditLimitPerReputation: 20,
  dailyInterestRate: 0.003,
  autoRepayReserve: 500,
} as const;

export const BANKRUPTCY_POLICY = {
  maxNegativeCashDays: 3,
  warningFixedCostDays: 1,
  cautionFixedCostDays: 3,
} as const;

export const GOAL_POLICY = {
  earlyRevenueStartingCashShare: 0.1,
  earlyReviewTarget: 8,
} as const;

export const ACQUISITION_POLICY = {
  synergyPerLogisticsLevel: 0.1,
  synergyPerReputation: 0.002,
} as const;

export const ACQUISITION_TARGETS: readonly AcquisitionTargetDefinition[] = [
  {
    id: "cafe-chain",
    name: "모닝빈 카페",
    businessType: "cafe",
    description: "대학가에서 인기 있는 카페 체인. 안정적인 음료와 디저트 매출을 낸다.",
    askingPrice: 6_000,
    baseDailyRevenue: 620,
    baseDailyProfit: 150,
    requiredReputation: 50,
  },
  {
    id: "convenience-chain",
    name: "올데이 편의점",
    businessType: "convenience",
    description: "역세권 중심의 편의점 사업자. 높은 회전율로 매일 꾸준한 수익을 낸다.",
    askingPrice: 8_500,
    baseDailyRevenue: 720,
    baseDailyProfit: 170,
    requiredReputation: 52,
  },
  {
    id: "mart-chain",
    name: "한가득 마트",
    businessType: "mart",
    description: "주택가 골목을 기반으로 한 동네 마트. 신선 식품과 생활용품을 판매한다.",
    askingPrice: 11_000,
    baseDailyRevenue: 860,
    baseDailyProfit: 230,
    requiredReputation: 55,
  },
  {
    id: "factory-chain",
    name: "정밀 공장",
    businessType: "factory",
    description: "부품을 생산해 여러 거래처에 납품하는 제조 회사. 납품 이익이 크다.",
    askingPrice: 15_000,
    baseDailyRevenue: 780,
    baseDailyProfit: 250,
    requiredReputation: 58,
  },
  {
    id: "hotel-chain",
    name: "루나 호텔",
    businessType: "hotel",
    description: "번화가의 중형 호텔. 객실 매출과 서비스 수익이 높다.",
    askingPrice: 18_000,
    baseDailyRevenue: 1_150,
    baseDailyProfit: 340,
    requiredReputation: 62,
  },
];

export const MARKET_POLICY = {
  logisticsBonusPerLevel: 0.07,
} as const;

export const MACRO_POLICY = {
  baselineInflation: 2,
  baselineInterestRate: 2.5,
  baselineUnemploymentRate: 4,
  inflationPriceSensitivity: 0.03,
  interestSensitivity: 0.08,
  laborCostSensitivity: 0.025,
} as const;

export const MARKET_REGIONS: readonly RegionMarketDefinition[] = [
  {
    id: "central",
    name: "중앙도시",
    country: "대한민국",
    domestic: true,
    description: "본사가 있는 국가의 중심 도시. 안정적인 수요와 낮은 진출 비용이 장점이다.",
    entryCost: 1_500,
    baseDailyRevenue: 380,
    costRate: 0.58,
    tariffRate: 0,
    requiredReputation: 52,
    gdpSensitivity: 0.8,
    confidenceSensitivity: 0.8,
  },
  {
    id: "harbor",
    name: "항만지역",
    country: "대한민국",
    domestic: true,
    description: "물류가 활발한 항만 도시. 유통 수요가 꾸준하고 물류 거점으로 좋다.",
    entryCost: 2_200,
    baseDailyRevenue: 460,
    costRate: 0.6,
    tariffRate: 0,
    requiredReputation: 55,
    gdpSensitivity: 1,
    confidenceSensitivity: 0.9,
  },
  {
    id: "industrial",
    name: "산업지역",
    country: "대한민국",
    domestic: true,
    description: "공장과 기업이 모인 산업 도시. 경기 변화에 민감하지만 매출 규모가 크다.",
    entryCost: 2_800,
    baseDailyRevenue: 540,
    costRate: 0.64,
    tariffRate: 0,
    requiredReputation: 58,
    gdpSensitivity: 1.2,
    confidenceSensitivity: 0.8,
  },
  {
    id: "novaland",
    name: "노바 자유시장",
    country: "노바랜드",
    domestic: false,
    description: "수입 관세가 낮은 해외 자유시장. 새로운 손님층을 만날 수 있다.",
    entryCost: 4_200,
    baseDailyRevenue: 680,
    costRate: 0.62,
    tariffRate: 0.08,
    requiredReputation: 62,
    gdpSensitivity: 1.3,
    confidenceSensitivity: 1,
  },
  {
    id: "solaria",
    name: "솔라 대도시",
    country: "솔라리아",
    domestic: false,
    description: "소비 수준이 높은 해외 대도시. 매출은 크지만 관세와 운영 비용이 높다.",
    entryCost: 6_000,
    baseDailyRevenue: 860,
    costRate: 0.65,
    tariffRate: 0.12,
    requiredReputation: 68,
    gdpSensitivity: 1.4,
    confidenceSensitivity: 1.1,
  },
];

export const COOKING = {
  baseMinutes: 6,
  minutesPerRecipeUnit: 3,
  maxMinutes: 20,
} as const;

export const STAFF_ROLES: readonly StaffRoleDefinition[] = [
  { id: "service", name: "홀", baseWage: 115, hiringCost: 250, capacityPerDay: 30, minWage: 80, maxWage: 200 },
  { id: "kitchen", name: "주방", baseWage: 130, hiringCost: 300, capacityPerDay: 300, minWage: 90, maxWage: 220 },
] as const;

export const STAFF_POLICY = {
  maxStaff: 8,
  startingSkill: 50,
  newHireSkill: 40,
  startingSatisfaction: 70,
  wageStep: 5,
  trainingCost: 200,
  trainingSkillGain: 8,
  dailySkillGain: 0.4,
  lowSatisfactionThreshold: 50,
  lowSatisfactionSkillGain: 0.1,
  wageSensitivity: 15,
  maxSatisfactionChangePerDay: 3,
} as const;

export const HYGIENE_POLICY = {
  starting: 70,
  dailyDecay: 0.5,
  wastePenalty: 1.5,
  cleaningCost: 120,
  cleaningGain: 12,
  lowThreshold: 40,
} as const;

export const SERVICE_POLICY = {
  waitMinutesPerOverload: 30,
  maxWaitMinutes: 60,
  waitPenaltyPerMinute: 4,
  hygieneWeight: 0.3,
  serviceWeight: 0.4,
  waitWeight: 0.3,
} as const;

export const DISTRICTS: readonly DistrictDefinition[] = [
  {
    id: "alley",
    name: "주택가 골목",
    description: "임대료가 싸고 경쟁이 적지만 유동 인구가 적어.",
    footTraffic: 0.78,
    spendingPower: 0.9,
    competition: 0.8,
    dailyRent: 120,
  },
  {
    id: "station",
    name: "역세권 상권",
    description: "유동 인구와 임대료가 무난한 기본 상권이야.",
    footTraffic: 1,
    spendingPower: 1,
    competition: 1,
    dailyRent: 180,
  },
  {
    id: "university",
    name: "대학가 상권",
    description: "젊은 손님이 많고 경쟁이 세지만 임대료가 조금 비싸.",
    footTraffic: 1.18,
    spendingPower: 1.08,
    competition: 1.12,
    dailyRent: 240,
  },
  {
    id: "downtown",
    name: "번화가 중심가",
    description: "유동 인구와 소비력이 가장 크지만 임대료와 경쟁도 가장 세.",
    footTraffic: 1.32,
    spendingPower: 1.25,
    competition: 1.3,
    dailyRent: 330,
  },
] as const;

export const STARTING_DISTRICT_ID: DistrictId = "station";

export const DISTRICT_POLICY = {
  movingCost: 800,
} as const;

// 금액 단위는 천 원이다. 예: 18,000은 1,800만 원.
export const INGREDIENTS: readonly IngredientDefinition[] = [
  { id: "rice", name: "쌀", unit: "인분", unitCost: 1.2, startingStock: 100, capacity: 200, shelfLifeDays: 30, supplierId: "rice-mill" },
  { id: "pork", name: "돼지고기", unit: "인분", unitCost: 2.1, startingStock: 35, capacity: 120, shelfLifeDays: 3, supplierId: "butcher" },
  { id: "vegetables", name: "채소", unit: "인분", unitCost: 0.8, startingStock: 70, capacity: 160, shelfLifeDays: 5, supplierId: "farm" },
  { id: "tofu", name: "두부", unit: "인분", unitCost: 1.0, startingStock: 35, capacity: 120, shelfLifeDays: 7, supplierId: "tofu-maker" },
] as const;

export const SUPPLIERS: readonly SupplierDefinition[] = [
  { id: "rice-mill", name: "동네 정미소", ingredientId: "rice", unitPrice: 1.2, deliveryDays: 1, reliability: 92 },
  { id: "butcher", name: "한결 정육점", ingredientId: "pork", unitPrice: 2.1, deliveryDays: 2, reliability: 84 },
  { id: "farm", name: "푸른들 농산", ingredientId: "vegetables", unitPrice: 0.8, deliveryDays: 1, reliability: 88 },
  { id: "tofu-maker", name: "매일두부", ingredientId: "tofu", unitPrice: 1.0, deliveryDays: 2, reliability: 78 },
] as const;

export const STARTING_MENUS: readonly MenuItem[] = [
  {
    id: "pork-bowl",
    name: "제육덮밥",
    description: "인기 메뉴 · 돼지고기와 채소",
    price: 14,
    popularity: 1.2,
    cookMinutes: 12,
    recipe: [
      { ingredientId: "rice", quantity: 1 },
      { ingredientId: "pork", quantity: 1 },
      { ingredientId: "vegetables", quantity: 1 },
    ],
  },
  {
    id: "kimchi-stew",
    name: "김치찌개",
    description: "든든한 한 끼 · 돼지고기와 채소",
    price: 13,
    popularity: 1.05,
    cookMinutes: 15,
    recipe: [
      { ingredientId: "rice", quantity: 1 },
      { ingredientId: "pork", quantity: 1 },
      { ingredientId: "vegetables", quantity: 1 },
    ],
  },
  {
    id: "soybean-stew",
    name: "된장찌개",
    description: "담백한 메뉴 · 두부와 채소",
    price: 12,
    popularity: 0.9,
    cookMinutes: 10,
    recipe: [
      { ingredientId: "rice", quantity: 1 },
      { ingredientId: "tofu", quantity: 1 },
      { ingredientId: "vegetables", quantity: 1 },
    ],
  },
] as const;

export const INDUSTRY_MODULES: Record<BusinessTypeId, IndustryModuleDefinition> = {
  restaurant: {
    businessType: "restaurant",
    operationName: "음식점 운영 모듈",
    summary: "메뉴와 식재료, 주방 처리량을 관리해.",
    revenueLabel: "매출",
    materialCostLabel: "재료비",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "홀", kitchen: "주방" },
    gradeNames: ["동네 식당", "인기 식당", "명소 식당", "대표 브랜드"],
    reviewComments: {
      positive: [
        "음식이 맛있고 매장이 깨끗했어요.",
        "직원이 친절하고 기다리지 않았어요.",
        "분위기도 좋고 다시 찾고 싶어요.",
      ],
      neutral: [
        "무난하게 맛있었어요.",
        "대체로 만족했지만 조금 더 빨랐으면 좋겠어요.",
        "가격에 비해 괜찮은 한 끼였어요.",
      ],
      negative: ["대기가 길어서 아쉬웠어요.", "매장이 조금 지저분했어요.", "응대가 느려서 아쉬웠습니다."],
    },
    demandMultiplier: 1,
    competitorPriceMultiplier: 1,
    utilitiesMultiplier: 1,
    serviceCapacityMultiplier: 1,
    kitchenCapacityMultiplier: 1,
    seatCapacityMultiplier: 1,
    prepLabel: "조리",
    productUnitLabel: "메뉴",
    productManagementLabel: "메뉴 관리",
    productDevelopLabel: "새 메뉴 개발",
    ingredientSectionLabel: "식재료 관리",
    competitorLabel: "경쟁 식당 평균 가격",
    competitorUnit: "인",
    demandLabel: "오늘 예상 손님",
    customerLabel: "손님",
    customerUnit: "명",
    introTitle: "작은 식당에서 시작하기",
    introDescription: "메뉴와 재료를 관리하며 단골을 만들어 봐.",
    seatLabel: "좌석",
    kitchenLabel: "주방",
    interiorLabel: "인테리어",
    ingredientNames: { rice: "쌀", pork: "돼지고기", vegetables: "채소", tofu: "두부" },
    ingredientUnits: { rice: "인분", pork: "인분", vegetables: "인분", tofu: "인분" },
    supplierNames: {
      "rice-mill": "동네 정미소",
      butcher: "한결 정육점",
      farm: "푸른들 농산",
      "tofu-maker": "매일두부",
    },
    products: STARTING_MENUS,
  },
  cafe: {
    businessType: "cafe",
    operationName: "카페 운영 모듈",
    summary: "커피와 디저트 품목, 원두·우유 등 원재료를 관리해.",
    revenueLabel: "음료·디저트 매출",
    materialCostLabel: "원재료비",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "바리스타", kitchen: "제조" },
    gradeNames: ["동네 카페", "인기 카페", "핫플 카페", "대표 카페 브랜드"],
    reviewComments: {
      positive: ["커피가 맛있고 매장이 깔끔했어요.", "디저트가 맛있고 분위기가 좋았어요."],
      neutral: ["무난한 맛이었어요.", "가격에 비해 괜찮았어요."],
      negative: ["대기가 길어서 아쉬웠어요.", "음료 맛이 조금 아쉬웠어요."],
    },
    demandMultiplier: 1.65,
    competitorPriceMultiplier: 0.54,
    utilitiesMultiplier: 1.1,
    serviceCapacityMultiplier: 1.45,
    kitchenCapacityMultiplier: 1.2,
    seatCapacityMultiplier: 1.3,
    prepLabel: "준비",
    productUnitLabel: "품목",
    productManagementLabel: "음료·디저트 관리",
    productDevelopLabel: "새 품목 개발",
    ingredientSectionLabel: "원재료 관리",
    competitorLabel: "경쟁 카페 평균 가격",
    competitorUnit: "잔",
    demandLabel: "오늘 예상 손님",
    customerLabel: "손님",
    customerUnit: "명",
    introTitle: "작은 카페에서 시작하기",
    introDescription: "음료와 디저트를 관리하며 단골 손님을 만들어 봐.",
    seatLabel: "테이블",
    kitchenLabel: "바 설비",
    interiorLabel: "인테리어",
    ingredientNames: { rice: "원두", pork: "우유", vegetables: "시럽", tofu: "디저트 생지" },
    ingredientUnits: { rice: "잔", pork: "팩", vegetables: "병", tofu: "개" },
    supplierNames: {
      "rice-mill": "로스터리 원두",
      butcher: "목장 우유",
      farm: "수제 시럽",
      "tofu-maker": "베이커리 생지",
    },
    products: [
      {
        id: "cafe-americano",
        name: "아메리카노",
        description: "기본 커피 · 원두",
        price: 7,
        popularity: 1.3,
        cookMinutes: 3,
        recipe: [{ ingredientId: "rice", quantity: 1 }],
      },
      {
        id: "cafe-latte",
        name: "카페라떼",
        description: "부드러운 우유 · 원두와 우유",
        price: 9,
        popularity: 1.15,
        cookMinutes: 4,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "pork", quantity: 1 },
        ],
      },
      {
        id: "cafe-dessert",
        name: "딸기 디저트",
        description: "달콤한 디저트 · 생지와 시럽",
        price: 8.5,
        popularity: 0.9,
        cookMinutes: 2,
        recipe: [
          { ingredientId: "tofu", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
    ],
  },
  convenience: {
    businessType: "convenience",
    operationName: "편의점 운영 모듈",
    summary: "간편식과 음료, 생활용품의 빠른 회전을 관리해.",
    revenueLabel: "상품 매출",
    materialCostLabel: "매입 원가",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "판매", kitchen: "물류" },
    gradeNames: ["동네 편의점", "단골 편의점", "핫플 편의점", "대표 편의점 브랜드"],
    reviewComments: {
      positive: ["간편하게 사기 좋았어요.", "물건이 잘 갖춰져 있었어요."],
      neutral: ["무난하게 이용했어요.", "가격이 괜찮았어요."],
      negative: ["진열이 복잡했어요.", "계산이 오래 걸렸어요."],
    },
    demandMultiplier: 1.8,
    competitorPriceMultiplier: 0.48,
    utilitiesMultiplier: 1.2,
    serviceCapacityMultiplier: 1.6,
    kitchenCapacityMultiplier: 1.5,
    seatCapacityMultiplier: 1.45,
    prepLabel: "진열",
    productUnitLabel: "상품",
    productManagementLabel: "판매 상품 관리",
    productDevelopLabel: "새 상품 개발",
    ingredientSectionLabel: "매입 상품 관리",
    competitorLabel: "경쟁 편의점 평균 가격",
    competitorUnit: "개",
    demandLabel: "오늘 예상 손님",
    customerLabel: "손님",
    customerUnit: "명",
    introTitle: "동네 편의점 시작하기",
    introDescription: "간편식과 생활용품의 빠른 회전을 관리해.",
    seatLabel: "진열대",
    kitchenLabel: "창고 설비",
    interiorLabel: "매장 환경",
    ingredientNames: { rice: "도시락·김밥", pork: "음료", vegetables: "과자·간식", tofu: "생활용품" },
    ingredientUnits: { rice: "개", pork: "개", vegetables: "개", tofu: "개" },
    supplierNames: {
      "rice-mill": "간편식 납품처",
      butcher: "음료 도매상",
      farm: "스낵 유통사",
      "tofu-maker": "생활용품 도매",
    },
    products: [
      {
        id: "convenience-gimbap",
        name: "삼각김밥",
        description: "간편 한 끼 · 도시락·김밥",
        price: 6.5,
        popularity: 1.25,
        cookMinutes: 2,
        recipe: [{ ingredientId: "rice", quantity: 1 }],
      },
      {
        id: "convenience-drink",
        name: "캔 음료",
        description: "빠른 음료 · 음료",
        price: 7,
        popularity: 1.15,
        cookMinutes: 2,
        recipe: [{ ingredientId: "pork", quantity: 1 }],
      },
      {
        id: "convenience-kit",
        name: "생활용품 세트",
        description: "필수 생활용품 · 생활용품과 간식",
        price: 8.5,
        popularity: 0.95,
        cookMinutes: 2,
        recipe: [
          { ingredientId: "tofu", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
    ],
  },
  mart: {
    businessType: "mart",
    operationName: "마트 운영 모듈",
    summary: "신선 식품과 정육, 생활용품의 넓은 진열을 관리해.",
    revenueLabel: "판매 매출",
    materialCostLabel: "매입 원가",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "진열", kitchen: "창고" },
    gradeNames: ["동네 마트", "단골 마트", "핫플 마트", "대표 마트 브랜드"],
    reviewComments: {
      positive: ["신선한 상품이 많았어요.", "품목이 다양해서 좋았어요."],
      neutral: ["필요한 걸 샀어요.", "가격은 보통이었어요."],
      negative: ["재고가 부족했어요.", "진열이 정리되지 않았어요."],
    },
    demandMultiplier: 1.7,
    competitorPriceMultiplier: 0.65,
    utilitiesMultiplier: 1.3,
    serviceCapacityMultiplier: 1.55,
    kitchenCapacityMultiplier: 1.4,
    seatCapacityMultiplier: 1.45,
    prepLabel: "진열",
    productUnitLabel: "품목",
    productManagementLabel: "판매 품목 관리",
    productDevelopLabel: "새 품목 개발",
    ingredientSectionLabel: "매입 품목 관리",
    competitorLabel: "경쟁 마트 평균 가격",
    competitorUnit: "개",
    demandLabel: "오늘 예상 손님",
    customerLabel: "손님",
    customerUnit: "명",
    introTitle: "동네 마트 시작하기",
    introDescription: "신선 식품과 생활용품의 진열을 관리해.",
    seatLabel: "진열대",
    kitchenLabel: "냉장 창고",
    interiorLabel: "매장 환경",
    ingredientNames: { rice: "신선 식품", pork: "정육·수산", vegetables: "채소·과일", tofu: "생활용품" },
    ingredientUnits: { rice: "개", pork: "개", vegetables: "개", tofu: "개" },
    supplierNames: {
      "rice-mill": "신선 식품 도매",
      butcher: "정육·수산 납품",
      farm: "농산물 직거래",
      "tofu-maker": "생활용품 도매",
    },
    products: [
      {
        id: "mart-basket",
        name: "신선 장바구니",
        description: "신선 식품 모음 · 신선 식품과 채소",
        price: 9.5,
        popularity: 1.2,
        cookMinutes: 2,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
      {
        id: "mart-meat",
        name: "정육 팩",
        description: "손님 인기 품목 · 정육과 채소",
        price: 11,
        popularity: 1.05,
        cookMinutes: 2,
        recipe: [
          { ingredientId: "pork", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
      {
        id: "mart-living",
        name: "생활용품 묶음",
        description: "생활 필수품 · 생활용품과 신선 식품",
        price: 8,
        popularity: 0.9,
        cookMinutes: 2,
        recipe: [
          { ingredientId: "tofu", quantity: 1 },
          { ingredientId: "rice", quantity: 1 },
        ],
      },
    ],
  },
  hotel: {
    businessType: "hotel",
    operationName: "호텔 운영 모듈",
    summary: "객실 상품과 조식, 비품·서비스를 관리해.",
    revenueLabel: "객실 매출",
    materialCostLabel: "객실 운영 원가",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "프런트", kitchen: "하우스키핑" },
    gradeNames: ["작은 숙소", "인기 호텔", "명소 호텔", "대표 호텔 브랜드"],
    reviewComments: {
      positive: ["객실이 깨끗하고 편안했어요.", "서비스가 친절했어요."],
      neutral: ["무난한 숙박이었어요.", "가격에 맞는 객실이었어요."],
      negative: ["객실이 지저분했어요.", "응대가 느렸어요."],
    },
    demandMultiplier: 0.45,
    competitorPriceMultiplier: 2,
    utilitiesMultiplier: 1.5,
    serviceCapacityMultiplier: 1,
    kitchenCapacityMultiplier: 1,
    seatCapacityMultiplier: 1,
    prepLabel: "준비",
    productUnitLabel: "객실 상품",
    productManagementLabel: "객실 상품 관리",
    productDevelopLabel: "새 객실 상품 개발",
    ingredientSectionLabel: "객실 비품 관리",
    competitorLabel: "경쟁 호텔 평균 객실료",
    competitorUnit: "실",
    demandLabel: "오늘 예상 투숙객",
    customerLabel: "투숙객",
    customerUnit: "명",
    introTitle: "작은 호텔 시작하기",
    introDescription: "객실 상품과 서비스 품질을 관리하며 투숙객을 모아.",
    seatLabel: "객실",
    kitchenLabel: "조식·서비스 설비",
    interiorLabel: "호텔 인테리어",
    ingredientNames: { rice: "객실 비품", pork: "조식 재료", vegetables: "청소·세탁 용품", tofu: "웰컴 어메니티" },
    ingredientUnits: { rice: "실", pork: "인분", vegetables: "회", tofu: "세트" },
    supplierNames: {
      "rice-mill": "호텔 비품 납품",
      butcher: "조식 식자재",
      farm: "세탁·청소 용품",
      "tofu-maker": "웰컴 어메니티",
    },
    products: [
      {
        id: "hotel-standard",
        name: "스탠다드 객실",
        description: "기본 객실 · 비품과 청소 용품",
        price: 24,
        popularity: 1.2,
        cookMinutes: 8,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
      {
        id: "hotel-deluxe",
        name: "디럭스 객실",
        description: "조식 포함 객실 · 비품, 조식, 어메니티",
        price: 29,
        popularity: 1.05,
        cookMinutes: 10,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "pork", quantity: 1 },
          { ingredientId: "tofu", quantity: 1 },
        ],
      },
      {
        id: "hotel-suite",
        name: "스위트 객실",
        description: "프리미엄 객실 · 모든 비품과 서비스",
        price: 30,
        popularity: 0.85,
        cookMinutes: 12,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "pork", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
          { ingredientId: "tofu", quantity: 1 },
        ],
      },
    ],
  },
  factory: {
    businessType: "factory",
    operationName: "공장 운영 모듈",
    summary: "원자재와 생산 설비를 관리하고 완제품을 납품해.",
    revenueLabel: "납품 매출",
    materialCostLabel: "제조 원가",
    laborCostLabel: "인건비",
    staffRoleNames: { service: "생산", kitchen: "설비" },
    gradeNames: ["작은 공방", "인기 공장", "명소 공장", "대표 제조 브랜드"],
    reviewComments: {
      positive: ["납품 품질이 좋았어요.", "일정대로 잘 납품됐어요."],
      neutral: ["무난한 품질이었어요.", "가격이 적정했어요."],
      negative: ["납품이 늦어서 아쉬웠어요.", "품질이 기대에 못 미쳤어요."],
    },
    demandMultiplier: 0.5,
    competitorPriceMultiplier: 2,
    utilitiesMultiplier: 1.6,
    serviceCapacityMultiplier: 1.2,
    kitchenCapacityMultiplier: 1.5,
    seatCapacityMultiplier: 1,
    prepLabel: "생산",
    productUnitLabel: "생산 품목",
    productManagementLabel: "생산 품목 관리",
    productDevelopLabel: "새 생산 품목 개발",
    ingredientSectionLabel: "원자재·부품 관리",
    competitorLabel: "경쟁 공장 평균 납품가",
    competitorUnit: "건",
    demandLabel: "오늘 예상 납품",
    customerLabel: "납품",
    customerUnit: "건",
    introTitle: "작은 공장 시작하기",
    introDescription: "원자재와 생산 설비, 납품 일정을 관리해.",
    seatLabel: "생산 라인",
    kitchenLabel: "생산 설비",
    interiorLabel: "작업장 환경",
    ingredientNames: { rice: "원자재 A", pork: "원자재 B", vegetables: "부품", tofu: "포장재" },
    ingredientUnits: { rice: "개", pork: "개", vegetables: "개", tofu: "개" },
    supplierNames: {
      "rice-mill": "원자재 A 납품",
      butcher: "원자재 B 납품",
      farm: "부품 조달처",
      "tofu-maker": "포장재 도매",
    },
    products: [
      {
        id: "factory-standard",
        name: "표준 부품 세트",
        description: "기본 납품 품목 · 원자재 A와 부품",
        price: 22,
        popularity: 1.15,
        cookMinutes: 15,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
        ],
      },
      {
        id: "factory-premium",
        name: "고급 부품 세트",
        description: "고급 납품 품목 · 원자재 B, 부품, 포장재",
        price: 27,
        popularity: 1,
        cookMinutes: 18,
        recipe: [
          { ingredientId: "pork", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
          { ingredientId: "tofu", quantity: 1 },
        ],
      },
      {
        id: "factory-kit",
        name: "산업용 키트",
        description: "대형 납품 키트 · 모든 원자재와 부품",
        price: 30,
        popularity: 0.85,
        cookMinutes: 20,
        recipe: [
          { ingredientId: "rice", quantity: 1 },
          { ingredientId: "pork", quantity: 1 },
          { ingredientId: "vegetables", quantity: 1 },
          { ingredientId: "tofu", quantity: 1 },
        ],
      },
    ],
  },
};

const STAFF_NAMES = ["민지", "도윤", "서연", "지호", "하은", "준우", "수아", "현우"] as const;
const REVIEW_AUTHORS = ["김*연", "박*준", "이*서", "최*우", "정*아", "한*민", "오*진", "윤*호"] as const;
const POSITIVE_REVIEWS = [
  "음식이 맛있고 매장이 깨끗했어요.",
  "직원이 친절하고 기다리지 않았어요.",
  "분위기도 좋고 다시 찾고 싶어요.",
] as const;
const NEUTRAL_REVIEWS = [
  "무난하게 맛있었어요.",
  "대체로 만족했지만 조금 더 빨랐으면 좋겠어요.",
  "가격에 비해 괜찮은 한 끼였어요.",
] as const;
const NEGATIVE_REVIEWS = [
  "대기가 길어서 아쉬웠어요.",
  "매장이 조금 지저분했어요.",
  "응대가 느려서 아쉬웠습니다.",
] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pseudoRandom(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

export function calculateSupplierPriceMultiplier(
  supplierIndex: number,
  day: number,
  macro: MacroEconomyState = calculateMacroEconomy(day),
): number {
  const wave =
    Math.sin(day * 0.55 + supplierIndex * 1.7) * 0.11 +
    Math.sin(day * 1.37 + supplierIndex * 2.3) * 0.05 +
    Math.cos(day * 0.21 + supplierIndex) * 0.04;
  const inflationMultiplier = getInflationPriceMultiplier(macro);
  return Math.round(clamp((1 + wave) * inflationMultiplier, 0.82, 1.26) * 100) / 100;
}

function calculateDelayDays(reliability: number, supplierIndex: number, day: number): number {
  const risk = clamp((100 - reliability) / 100, 0, 1);
  const roll = pseudoRandom((day + 1) * 37.13 + supplierIndex * 11.71);
  if (roll < risk * 0.35) return 2;
  if (roll < risk * 1.3) return 1;
  return 0;
}

function getIngredientDefinition(id: IngredientId): IngredientDefinition {
  const definition = INGREDIENTS.find((item) => item.id === id);
  if (!definition) throw new Error(`알 수 없는 식재료: ${id}`);
  return definition;
}

export function getIndustryModule(businessType: BusinessTypeId): IndustryModuleDefinition {
  const module = INDUSTRY_MODULES[businessType];
  if (!module) throw new Error(`알 수 없는 업종 모듈: ${businessType}`);
  return module;
}

export function getModuleIngredientName(businessType: BusinessTypeId, id: IngredientId): string {
  return getIndustryModule(businessType).ingredientNames[id];
}

export function getModuleIngredientUnit(businessType: BusinessTypeId, id: IngredientId): string {
  return getIndustryModule(businessType).ingredientUnits[id];
}

export function getModuleSupplierName(businessType: BusinessTypeId, id: SupplierId): string {
  return getIndustryModule(businessType).supplierNames[id];
}

export function getStaffRoleName(businessType: BusinessTypeId, role: StaffRole): string {
  return getIndustryModule(businessType).staffRoleNames[role];
}

export function getAccountingSummary(report: DailyReport): AccountingSummary {
  const round = (value: number): number => Math.round(value * 100) / 100;
  const materialCost = round(report.ingredientCost + report.expiredCost);
  const subsidiaryIncome = report.subsidiaryIncome ?? 0;
  const regionalIncome = report.regionalIncome ?? 0;
  const operatingProfit = round(
    report.revenue -
      report.ingredientCost -
      report.expiredCost -
      report.wages -
      report.rent -
      report.utilities +
      (report.royaltyIncome ?? 0) +
      subsidiaryIncome +
      regionalIncome,
  );
  return {
    revenue: report.revenue,
    materialCost,
    laborCost: report.wages,
    rent: report.rent,
    utilities: report.utilities,
    subsidiaryIncome,
    regionalIncome,
    operatingProfit,
    interestExpense: report.interestExpense,
    tax: report.tax,
    netProfit: report.netProfit,
  };
}

export function getAcquisitionTarget(id: string): AcquisitionTargetDefinition {
  const target = ACQUISITION_TARGETS.find((item) => item.id === id);
  if (!target) throw new Error(`알 수 없는 인수 대상: ${id}`);
  return target;
}

export function getSubsidiaryForecast(
  state: BusinessState,
  target: AcquisitionTargetDefinition,
): { revenue: number; profit: number } {
  const logisticsBonus = getLogisticsLevel(state).level * ACQUISITION_POLICY.synergyPerLogisticsLevel;
  const brandBonus =
    Math.max(0, state.reputation - target.requiredReputation) * ACQUISITION_POLICY.synergyPerReputation;
  const multiplier = 1 + logisticsBonus + brandBonus;
  return {
    revenue: Math.round(target.baseDailyRevenue * multiplier),
    profit: Math.round(target.baseDailyProfit * multiplier),
  };
}

export function calculateMacroEconomy(day: number): MacroEconomyState {
  const t = Math.max(0, day - 1);
  const cycle = Math.sin(t * 0.38);
  const slow = Math.sin(t * 0.19);
  const round = (value: number, digits = 1): number => {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
  };
  const gdpGrowth = round(clamp(2.2 + cycle * 2.5, -2.5, 6.5));
  const inflationRate = round(clamp(2 + slow * 1.2, 0.2, 5.5));
  const interestRate = round(clamp(2.5 + slow * 0.6 + cycle * 0.2, 0.5, 5.5), 2);
  const consumerConfidence = Math.round(clamp(100 + cycle * 10 + slow * 4, 70, 130));
  const unemploymentRate = round(clamp(4 - cycle * 0.8 + slow * 0.3, 2, 8));
  const phase: MacroPhase =
    gdpGrowth >= 3.2 ? "expansion" : gdpGrowth >= 1.4 ? "stable" : gdpGrowth >= 0.2 ? "slowdown" : "recession";
  return { gdpGrowth, inflationRate, interestRate, consumerConfidence, unemploymentRate, phase };
}

export function getMacroDemandMultiplier(macro: MacroEconomyState): number {
  const multiplier =
    1 + ((macro.consumerConfidence - 100) / 100) * 0.6 + ((macro.gdpGrowth - 2.2) / 100) * 0.25;
  return Math.round(clamp(multiplier, 0.88, 1.12) * 1000) / 1000;
}

export function getInflationPriceMultiplier(macro: MacroEconomyState): number {
  const multiplier =
    1 + (macro.inflationRate - MACRO_POLICY.baselineInflation) * MACRO_POLICY.inflationPriceSensitivity;
  return Math.round(clamp(multiplier, 0.9, 1.15) * 1000) / 1000;
}

export function getInterestRateMultiplier(macro: MacroEconomyState): number {
  const multiplier =
    1 + (macro.interestRate - MACRO_POLICY.baselineInterestRate) * MACRO_POLICY.interestSensitivity;
  return Math.round(clamp(multiplier, 0.75, 1.5) * 1000) / 1000;
}

export function getLaborCostMultiplier(macro: MacroEconomyState): number {
  const multiplier =
    1 +
    (MACRO_POLICY.baselineUnemploymentRate - macro.unemploymentRate) *
      MACRO_POLICY.laborCostSensitivity;
  return Math.round(clamp(multiplier, 0.9, 1.12) * 1000) / 1000;
}

function getDailyInterestRateForMacro(macro: MacroEconomyState): number {
  return (
    Math.round(FINANCE_POLICY.dailyInterestRate * getInterestRateMultiplier(macro) * 1_000_000) /
    1_000_000
  );
}

export function getLoanDailyInterestRate(state: Pick<BusinessState, "macro">): number {
  return getDailyInterestRateForMacro(state.macro);
}

export function getRegionMarketForecast(
  state: BusinessState,
  region: RegionMarketDefinition,
): { revenue: number; cost: number; tariff: number; profit: number } {
  const brandFactor = 0.75 + clamp(state.reputation, 0, 100) / 200;
  const macroFactor = clamp(
    1 +
      (state.macro.gdpGrowth / 100) * region.gdpSensitivity +
      ((state.macro.consumerConfidence - 100) / 100) * region.confidenceSensitivity,
    0.7,
    1.3,
  );
  const logisticsFactor = 1 + getLogisticsLevel(state).level * MARKET_POLICY.logisticsBonusPerLevel;
  const revenue = Math.round(region.baseDailyRevenue * brandFactor * macroFactor * logisticsFactor);
  const cost = Math.round(revenue * region.costRate * 100) / 100;
  const tariff = Math.round(revenue * region.tariffRate * 100) / 100;
  const profit = Math.round((revenue - cost - tariff) * 100) / 100;
  return { revenue, cost, tariff, profit };
}

export function enterRegionMarket(
  state: BusinessState,
  regionId: RegionId,
): { state: BusinessState; entered: boolean; reason?: string } {
  if (!state.headquarters.established) {
    return { state, entered: false, reason: "본사를 먼저 설립해 주세요." };
  }
  const region = MARKET_REGIONS.find((item) => item.id === regionId);
  if (!region) {
    return { state, entered: false, reason: "알 수 없는 시장입니다." };
  }
  const current = state.marketExpansion.regions.find((item) => item.regionId === regionId);
  if (current?.entered) {
    return { state, entered: false, reason: "이미 진출한 시장입니다." };
  }
  if (state.reputation < region.requiredReputation) {
    return {
      state,
      entered: false,
      reason: `브랜드 평판 ${region.requiredReputation} 이상이 필요합니다.`,
    };
  }
  if (state.cash < region.entryCost) {
    return { state, entered: false, reason: "시장 진출 자금이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - region.entryCost,
      marketExpansion: {
        ...state.marketExpansion,
        regions: state.marketExpansion.regions.map((item) =>
          item.regionId === regionId
            ? { ...item, entered: true, enteredOn: state.day }
            : item,
        ),
        totalInvested: state.marketExpansion.totalInvested + region.entryCost,
      },
    },
    entered: true,
  };
}

export function acquireCompany(
  state: BusinessState,
  targetId: string,
): { state: BusinessState; acquired: boolean; subsidiary?: SubsidiaryState; reason?: string } {
  if (!state.headquarters.established) {
    return { state, acquired: false, reason: "본사를 먼저 설립해 주세요." };
  }
  const target = ACQUISITION_TARGETS.find((item) => item.id === targetId);
  if (!target) {
    return { state, acquired: false, reason: "인수 대상 기업을 찾을 수 없습니다." };
  }
  if (state.acquisition.subsidiaries.some((item) => item.id === target.id)) {
    return { state, acquired: false, reason: "이미 인수한 기업입니다." };
  }
  if (state.reputation < target.requiredReputation) {
    return {
      state,
      acquired: false,
      reason: `브랜드 평판 ${target.requiredReputation} 이상이 필요합니다.`,
    };
  }
  if (state.cash < target.askingPrice) {
    return { state, acquired: false, reason: "인수 자금이 부족합니다." };
  }
  const subsidiary: SubsidiaryState = {
    id: target.id,
    name: target.name,
    businessType: target.businessType,
    acquiredOn: state.day,
    purchasePrice: target.askingPrice,
    lastProfit: 0,
    totalProfit: 0,
  };
  return {
    state: {
      ...state,
      cash: state.cash - target.askingPrice,
      acquisition: {
        ...state.acquisition,
        subsidiaries: [...state.acquisition.subsidiaries, subsidiary],
        totalInvested: state.acquisition.totalInvested + target.askingPrice,
      },
    },
    acquired: true,
    subsidiary,
  };
}

export function getStaffSummary(state: BusinessState): StaffSummary {
  const headcount = state.employees.length;
  const baseDailyWage = state.employees.reduce((sum, employee) => sum + employee.dailyWage, 0);
  const totalDailyWage =
    Math.round(baseDailyWage * getLaborCostMultiplier(state.macro) * 100) / 100;
  const average = (values: number[]): number =>
    values.length > 0
      ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
      : 0;
  return {
    headcount,
    totalDailyWage,
    averageSkill: average(state.employees.map((employee) => employee.skill)),
    averageSatisfaction: average(state.employees.map((employee) => employee.satisfaction)),
    serviceCount: state.employees.filter((employee) => employee.role === "service").length,
    kitchenCount: state.employees.filter((employee) => employee.role === "kitchen").length,
  };
}

export function getStaffRole(role: StaffRole): StaffRoleDefinition {
  const definition = STAFF_ROLES.find((item) => item.id === role);
  if (!definition) throw new Error(`알 수 없는 직무: ${role}`);
  return definition;
}

function getStock(state: BusinessState, id: IngredientId): number {
  return state.ingredients.find((item) => item.id === id)?.quantity ?? 0;
}

function getBatchStock(batches: readonly IngredientBatch[], id: IngredientId): number {
  return batches.reduce(
    (total, batch) => total + (batch.ingredientId === id ? batch.quantity : 0),
    0,
  );
}

function summarizeBatches(batches: readonly IngredientBatch[]): IngredientStock[] {
  return INGREDIENTS.map((definition) => ({
    id: definition.id,
    quantity: getBatchStock(batches, definition.id),
  }));
}

function getRecipeCost(menu: MenuItem): number {
  return menu.recipe.reduce(
    (total, requirement) =>
      total + getIngredientDefinition(requirement.ingredientId).unitCost * requirement.quantity,
    0,
  );
}

function consumeIngredient(
  batches: IngredientBatch[],
  ingredientId: IngredientId,
  quantity: number,
): void {
  let remaining = quantity;
  const fifoBatches = batches
    .filter((batch) => batch.ingredientId === ingredientId && batch.quantity > 0)
    .sort((a, b) => a.expiresOn - b.expiresOn || a.purchasedOn - b.purchasedOn);

  for (const batch of fifoBatches) {
    if (remaining <= 0) break;
    const used = Math.min(batch.quantity, remaining);
    batch.quantity -= used;
    remaining -= used;
  }

  if (remaining > 0) {
    throw new Error(`식재료 재고가 부족합니다: ${ingredientId}`);
  }
}

export function getBusinessType(id: BusinessTypeId): BusinessTypeDefinition {
  const definition = BUSINESS_TYPES.find((item) => item.id === id);
  if (!definition) throw new Error("업종 정보를 찾을 수 없습니다.");
  return definition;
}

export function startBusiness(businessTypeId: BusinessTypeId): { state: BusinessState | null; reason?: string } {
  const definition = BUSINESS_TYPES.find((item) => item.id === businessTypeId);
  if (!definition) return { state: null, reason: "알 수 없는 업종입니다." };
  if (!definition.playable) {
    return { state: null, reason: `${definition.name} 운영 모듈은 아직 준비 중입니다.` };
  }
  return { state: createInitialState(definition.id) };
}

export function createInitialState(businessType: BusinessTypeId = "restaurant"): BusinessState {
  const definition = BUSINESS_TYPES.find((item) => item.id === businessType) ?? BUSINESS_TYPES[0];
  if (!definition) throw new Error("업종 정보를 찾을 수 없습니다.");
  const module = getIndustryModule(definition.id);
  const startDistrict = DISTRICTS.find((item) => item.id === definition.startingDistrictId);
  const ingredientBatches = INGREDIENTS.map((item) => ({
    id: `initial-${item.id}`,
    ingredientId: item.id,
    quantity: item.startingStock,
    purchasedOn: 1,
    expiresOn: item.shelfLifeDays,
  }));

  const employees: Employee[] = Array.from({ length: ECONOMY.startingStaff }, (_, index) => ({
    id: `employee-${index + 1}`,
    name: STAFF_NAMES[index % STAFF_NAMES.length] ?? `직원 ${index + 1}`,
    role: "service",
    skill: STAFF_POLICY.startingSkill,
    dailyWage: getStaffRole("service").baseWage,
    satisfaction: STAFF_POLICY.startingSatisfaction,
  }));

  return {
    businessName: definition.defaultName,
    businessType: definition.id,
    day: 1,
    cash: definition.startingCash,
    cashShortageDays: 0,
    closedOn: null,
    totalRevenue: 0,
    totalNetProfit: 0,
    reputation: definition.startingReputation,
    brandReviewCount: 0,
    brandRatingTotal: 0,
    hygiene: HYGIENE_POLICY.starting,
    districtId: definition.startingDistrictId,
    staff: ECONOMY.startingStaff,
    employees,
    headquarters: { established: false, logisticsLevel: 0 },
    franchise: {
      established: false,
      royaltyRate: FRANCHISE_POLICY.defaultRoyaltyRate,
      franchisees: [],
      totalRoyalties: 0,
      totalFees: 0,
      totalRecruitingCosts: 0,
    },
    finance: {
      loan: null,
      autoRepay: false,
      totalBorrowed: 0,
      totalRepaid: 0,
      totalInterestPaid: 0,
      totalTaxPaid: 0,
    },
    acquisition: {
      subsidiaries: [],
      totalInvested: 0,
      totalSubsidiaryProfit: 0,
    },
    macro: calculateMacroEconomy(1),
    marketExpansion: {
      regions: MARKET_REGIONS.map((region) => ({
        regionId: region.id,
        entered: false,
        enteredOn: null,
        lastRevenue: 0,
        lastProfit: 0,
        totalRevenue: 0,
        totalProfit: 0,
      })),
      totalInvested: 0,
      totalRegionalProfit: 0,
    },
    manager: null,
    autoManage: false,
    competitorPrice:
      definition.id === "restaurant" || !startDistrict
        ? 14
        : Math.round(calculateCompetitorPrice(1, startDistrict) * module.competitorPriceMultiplier * 100) / 100,
    economyIndex: 1,
    ingredients: summarizeBatches(ingredientBatches),
    ingredientBatches,
    supplierOrders: [],
    suppliers: SUPPLIERS.map((supplier) => ({
      supplierId: supplier.id,
      unitPrice: supplier.unitPrice,
      priceMultiplier: 1,
      reliability: supplier.reliability,
    })),
    kitchenLevel: 1,
    seatLevel: 1,
    interiorLevel: 1,
    discountExpiring: false,
    emergencyMenuAdjust: false,
    autoOrderRules: INGREDIENTS.map((item) => ({
      ingredientId: item.id,
      enabled: false,
      reorderPoint: Math.min(item.capacity, Math.max(10, Math.round((item.capacity * 0.15) / 5) * 5)),
      orderQuantity: ECONOMY.purchaseBatch,
    })),
    menus: module.products.map((product) => ({ ...product, recipe: product.recipe.map((part) => ({ ...part })) })),
    history: [],
    yesterdaySettings: null,
    secondBranch: null,
  };
}

export function setMenuPrice(state: BusinessState, menuId: string, price: number): BusinessState {
  if (!Number.isFinite(price)) return state;
  return {
    ...state,
    menus: state.menus.map((menu) =>
      menu.id === menuId
        ? { ...menu, price: clamp(price, ECONOMY.minimumPrice, ECONOMY.maximumPrice) }
        : menu,
    ),
  };
}

function recipeKey(parts: readonly RecipeRequirement[]): string {
  return [...parts]
    .sort((a, b) => a.ingredientId.localeCompare(b.ingredientId))
    .map((part) => `${part.ingredientId}:${part.quantity}`)
    .join(",");
}

export function calculateCookMinutes(recipe: readonly RecipeRequirement[]): number {
  const totalQuantity = recipe.reduce((total, part) => total + part.quantity, 0);
  return clamp(
    COOKING.baseMinutes + totalQuantity * COOKING.minutesPerRecipeUnit,
    COOKING.baseMinutes,
    COOKING.maxMinutes,
  );
}

export function developMenu(
  state: BusinessState,
  draft: MenuDraft,
): { state: BusinessState; menu: MenuItem | null; reason?: string } {
  if (state.menus.length >= MENU_DEVELOPMENT.maxMenus) {
    return { state, menu: null, reason: `메뉴는 최대 ${MENU_DEVELOPMENT.maxMenus}개까지 운영할 수 있습니다.` };
  }
  const name = typeof draft?.name === "string" ? draft.name.trim() : "";
  if (!name) return { state, menu: null, reason: "메뉴 이름을 입력해 주세요." };
  if (name.length > MENU_DEVELOPMENT.nameMaxLength) {
    return { state, menu: null, reason: `메뉴 이름은 ${MENU_DEVELOPMENT.nameMaxLength}자 이하로 입력해 주세요.` };
  }
  if (state.menus.some((menu) => menu.name === name)) {
    return { state, menu: null, reason: "이미 같은 이름의 메뉴가 있습니다." };
  }
  if (!Number.isFinite(draft.price) || draft.price <= 0) {
    return { state, menu: null, reason: "메뉴 가격이 올바르지 않습니다." };
  }
  if (state.cash < MENU_DEVELOPMENT.cost) {
    return { state, menu: null, reason: "메뉴 개발비가 부족합니다." };
  }
  const requested = Array.isArray(draft.recipe) ? draft.recipe : [];
  const quantities = new Map<IngredientId, number>();
  for (const part of requested) {
    if (!part || !INGREDIENTS.some((item) => item.id === part.ingredientId)) {
      return { state, menu: null, reason: "알 수 없는 재료가 포함되어 있습니다." };
    }
    if (
      !Number.isFinite(part.quantity) ||
      !Number.isInteger(part.quantity) ||
      part.quantity < 1 ||
      part.quantity > MENU_DEVELOPMENT.maxRecipeQuantity
    ) {
      return {
        state,
        menu: null,
        reason: `재료 수량은 1~${MENU_DEVELOPMENT.maxRecipeQuantity} 사이의 정수로 입력해 주세요.`,
      };
    }
    const merged = (quantities.get(part.ingredientId) ?? 0) + part.quantity;
    if (merged > MENU_DEVELOPMENT.maxRecipeQuantity) {
      return {
        state,
        menu: null,
        reason: `재료 수량은 1~${MENU_DEVELOPMENT.maxRecipeQuantity} 사이의 정수로 입력해 주세요.`,
      };
    }
    quantities.set(part.ingredientId, merged);
  }
  if (quantities.size === 0) return { state, menu: null, reason: "재료를 하나 이상 선택해 주세요." };

  const recipe: RecipeRequirement[] = [...quantities.entries()].map(([ingredientId, quantity]) => ({
    ingredientId,
    quantity,
  }));
  const recipeCost = recipe.reduce(
    (total, part) => total + getIngredientDefinition(part.ingredientId).unitCost * part.quantity,
    0,
  );
  const totalQuantity = recipe.reduce((total, part) => total + part.quantity, 0);
  let popularity =
    0.7 + recipe.length * 0.08 + Math.min(totalQuantity, 4) * 0.03 + (recipeCost >= 5 ? 0.08 : 0);
  const key = recipeKey(recipe);
  if (state.menus.some((menu) => recipeKey(menu.recipe) === key)) popularity -= 0.2;
  popularity = clamp(Math.round(popularity * 100) / 100, 0.6, 1.25);

  let sequence = state.menus.length + 1;
  let id = `custom-${state.day}-${sequence}`;
  while (state.menus.some((menu) => menu.id === id)) {
    sequence += 1;
    id = `custom-${state.day}-${sequence}`;
  }
  const menu: MenuItem = {
    id,
    name,
    description:
      "개발 메뉴 · " + recipe.map((part) => getIngredientDefinition(part.ingredientId).name).join("·"),
    price: clamp(draft.price, ECONOMY.minimumPrice, ECONOMY.maximumPrice),
    popularity,
    cookMinutes: calculateCookMinutes(recipe),
    recipe,
  };
  return {
    state: { ...state, cash: state.cash - MENU_DEVELOPMENT.cost, menus: [...state.menus, menu] },
    menu,
  };
}

export function removeMenu(
  state: BusinessState,
  menuId: string,
): { state: BusinessState; removed: boolean; reason?: string } {
  if (!state.menus.some((menu) => menu.id === menuId)) {
    return { state, removed: false, reason: "메뉴를 찾을 수 없습니다." };
  }
  if (state.menus.length <= 1) {
    return { state, removed: false, reason: "메뉴는 최소 한 개는 남아야 합니다." };
  }
  return { state: { ...state, menus: state.menus.filter((menu) => menu.id !== menuId) }, removed: true };
}

export function setAutoOrderRule(
  state: BusinessState,
  ingredientId: IngredientId,
  patch: Partial<Pick<AutoOrderRule, "enabled" | "reorderPoint" | "orderQuantity">>,
): BusinessState {
  const definition = INGREDIENTS.find((item) => item.id === ingredientId);
  if (!definition) return state;
  const current = state.autoOrderRules.find((rule) => rule.ingredientId === ingredientId);
  if (!current) return state;
  let enabled = current.enabled;
  if (patch.enabled !== undefined) {
    if (typeof patch.enabled !== "boolean") return state;
    enabled = patch.enabled;
  }
  let reorderPoint = current.reorderPoint;
  if (patch.reorderPoint !== undefined) {
    if (!Number.isFinite(patch.reorderPoint)) return state;
    reorderPoint = clamp(Math.floor(patch.reorderPoint), 0, definition.capacity);
  }
  let orderQuantity = current.orderQuantity;
  if (patch.orderQuantity !== undefined) {
    if (!Number.isFinite(patch.orderQuantity)) return state;
    orderQuantity = clamp(Math.floor(patch.orderQuantity), 1, definition.capacity);
  }
  return {
    ...state,
    autoOrderRules: state.autoOrderRules.map((rule) =>
      rule.ingredientId === ingredientId ? { ...rule, enabled, reorderPoint, orderQuantity } : rule,
    ),
  };
}

function captureStoreSettings(state: BusinessState): StoreSettingsSnapshot {
  const menuPrices: Record<string, number> = {};
  for (const menu of state.menus) menuPrices[menu.id] = menu.price;
  return {
    day: state.day,
    menuPrices,
    discountExpiring: state.discountExpiring,
    emergencyMenuAdjust: state.emergencyMenuAdjust,
    autoOrderRules: state.autoOrderRules.map((rule) => ({ ...rule })),
  };
}

export function restoreYesterdaySettings(
  state: BusinessState,
): { state: BusinessState; restored: boolean; changed: boolean; reason?: string } {
  const snapshot = state.yesterdaySettings;
  if (!snapshot) {
    return {
      state,
      restored: false,
      changed: false,
      reason: "어제 저장된 설정이 없습니다. 하루 영업을 마치면 생깁니다.",
    };
  }
  let next = state;
  for (const menu of state.menus) {
    const price = snapshot.menuPrices[menu.id];
    if (typeof price === "number" && Number.isFinite(price)) {
      next = setMenuPrice(next, menu.id, price);
    }
  }
  next = setExpiryResponse(next, {
    discountExpiring: snapshot.discountExpiring,
    emergencyMenuAdjust: snapshot.emergencyMenuAdjust,
  });
  const savedRules = new Map(snapshot.autoOrderRules.map((rule) => [rule.ingredientId, rule]));
  for (const rule of state.autoOrderRules) {
    const saved = savedRules.get(rule.ingredientId);
    if (!saved) continue;
    next = setAutoOrderRule(next, rule.ingredientId, {
      enabled: saved.enabled,
      reorderPoint: saved.reorderPoint,
      orderQuantity: saved.orderQuantity,
    });
  }
  const changed =
    next.discountExpiring !== state.discountExpiring ||
    next.emergencyMenuAdjust !== state.emergencyMenuAdjust ||
    next.menus.some((menu, index) => menu.price !== state.menus[index]?.price) ||
    next.autoOrderRules.some((rule, index) => {
      const before = state.autoOrderRules[index];
      return (
        !before ||
        before.enabled !== rule.enabled ||
        before.reorderPoint !== rule.reorderPoint ||
        before.orderQuantity !== rule.orderQuantity
      );
    });
  return { state: next, restored: true, changed };
}

export const AUTO_ORDER_PRESETS: readonly AutoOrderPreset[] = [
  {
    id: "frugal",
    name: "절약형",
    description: "창고의 10%가 남으면 20%를 주문해요. 재고 부담이 적어요.",
    reorderShare: 0.1,
    orderShare: 0.2,
  },
  {
    id: "balanced",
    name: "표준형",
    description: "창고의 25%가 남으면 40%를 주문해요. 품절과 재고의 균형을 맞춰요.",
    reorderShare: 0.25,
    orderShare: 0.4,
  },
  {
    id: "generous",
    name: "넉넉형",
    description: "창고의 40%가 남으면 60%를 주문해요. 바쁜 날 품절을 줄여요.",
    reorderShare: 0.4,
    orderShare: 0.6,
  },
];

function getCapacityLimitedDemand(state: BusinessState): number {
  const wanted = estimateCustomerDemand(state);
  if (wanted <= 0) return 0;
  return Math.max(0, Math.min(wanted, getServiceCapacity(state), getSeatCapacity(state)));
}

function getExpectedDailyUsage(state: BusinessState): Map<IngredientId, number> {
  const usage = new Map<IngredientId, number>();
  for (const definition of INGREDIENTS) usage.set(definition.id, 0);
  const totalDemand = getCapacityLimitedDemand(state);
  if (totalDemand <= 0) return usage;
  const soldByMenu = allocateDemand(state, totalDemand);
  for (const menu of state.menus) {
    const servings = soldByMenu.get(menu.id) ?? 0;
    if (servings <= 0) continue;
    for (const part of menu.recipe) {
      usage.set(part.ingredientId, (usage.get(part.ingredientId) ?? 0) + servings * part.quantity);
    }
  }
  return usage;
}

function getSupplierDeliveryDays(state: BusinessState, definition: IngredientDefinition): number {
  const supplier = SUPPLIERS.find((item) => item.id === definition.supplierId);
  if (!supplier) return 1;
  return Math.max(1, supplier.deliveryDays - getLogisticsLevel(state).deliverySpeedup);
}

export function getRecommendedOrders(state: BusinessState): RecommendedOrder[] {
  const usage = getExpectedDailyUsage(state);
  const recommended: RecommendedOrder[] = [];
  for (const definition of INGREDIENTS) {
    const expected = usage.get(definition.id) ?? 0;
    if (expected <= 0) continue;
    const dailyNeed = Math.max(1, Math.ceil(expected));
    const deliveryDays = getSupplierDeliveryDays(state, definition);
    const coverageDays = Math.min(deliveryDays + 1, Math.max(1, definition.shelfLifeDays));
    const target = dailyNeed * coverageDays;
    const currentStock = getStock(state, definition.id);
    const incoming = state.supplierOrders
      .filter((order) => order.ingredientId === definition.id && order.status === "pending")
      .reduce((sum, order) => sum + order.quantity, 0);
    const capacity = getIngredientCapacity(state, definition);
    const freeCapacity = Math.max(0, capacity - currentStock - incoming);
    const shortfall = Math.max(0, target - currentStock - incoming);
    if (shortfall <= 0 || freeCapacity <= 0) continue;
    const quantity = Math.min(freeCapacity, Math.ceil(shortfall / 5) * 5);
    if (quantity <= 0) continue;
    const supplierState = state.suppliers.find((item) => item.supplierId === definition.supplierId);
    const supplier = SUPPLIERS.find((item) => item.id === definition.supplierId);
    const listedPrice = supplierState?.unitPrice ?? supplier?.unitPrice ?? 0;
    const unitPrice = Math.round(listedPrice * (1 - getPurchaseDiscount(state)) * 100) / 100;
    recommended.push({
      ingredientId: definition.id,
      quantity,
      estimatedCost: Math.round(quantity * unitPrice * 100) / 100,
      dailyNeed,
      currentStock,
      incoming,
    });
  }
  return recommended;
}

export function placeRecommendedOrders(state: BusinessState): RecommendedOrderPlacement {
  const recommendations = getRecommendedOrders(state);
  if (!recommendations.length) {
    return {
      state,
      orders: [],
      totalCost: 0,
      skipped: [],
      reason: "지금은 추천 발주할 재료가 없어요.",
    };
  }
  let working = state;
  const orders: PlacedRecommendedOrder[] = [];
  const skipped: IngredientId[] = [];
  for (const recommendation of recommendations) {
    const placed = placeSupplierOrder(working, recommendation.ingredientId, recommendation.quantity);
    if (placed.order) {
      working = placed.state;
      orders.push({
        ingredientId: placed.order.ingredientId,
        quantity: placed.order.quantity,
        cost: placed.order.totalCost,
      });
    } else {
      skipped.push(recommendation.ingredientId);
    }
  }
  if (!orders.length) {
    return {
      state,
      orders: [],
      totalCost: 0,
      skipped,
      reason: "보유 현금이 부족해 추천 발주를 넣지 못했어요.",
    };
  }
  const totalCost = Math.round(orders.reduce((sum, order) => sum + order.cost, 0) * 100) / 100;
  return { state: working, orders, totalCost, skipped };
}

function getPresetRuleMap(
  state: BusinessState,
  preset: AutoOrderPreset,
): Map<IngredientId, AutoOrderRule> {
  const used = new Set<IngredientId>();
  for (const menu of state.menus) {
    for (const part of menu.recipe) used.add(part.ingredientId);
  }
  const rules = new Map<IngredientId, AutoOrderRule>();
  for (const definition of INGREDIENTS) {
    if (!used.has(definition.id)) {
      rules.set(definition.id, {
        ingredientId: definition.id,
        enabled: false,
        reorderPoint: 0,
        orderQuantity: 1,
      });
      continue;
    }
    const reorderPoint = clamp(
      Math.max(5, Math.ceil((definition.capacity * preset.reorderShare) / 5) * 5),
      1,
      definition.capacity,
    );
    const orderQuantity = clamp(
      Math.max(5, Math.ceil((definition.capacity * preset.orderShare) / 5) * 5),
      1,
      definition.capacity,
    );
    rules.set(definition.id, {
      ingredientId: definition.id,
      enabled: true,
      reorderPoint,
      orderQuantity,
    });
  }
  return rules;
}

export function applyAutoOrderPreset(
  state: BusinessState,
  presetId: AutoOrderPresetId,
): { state: BusinessState; applied: boolean; reason?: string } {
  const preset = AUTO_ORDER_PRESETS.find((item) => item.id === presetId);
  if (!preset) return { state, applied: false, reason: "알 수 없는 자동 발주 프리셋입니다." };
  const presetRules = getPresetRuleMap(state, preset);
  const autoOrderRules = state.autoOrderRules.map(
    (rule) => presetRules.get(rule.ingredientId) ?? rule,
  );
  return { state: { ...state, autoOrderRules }, applied: true };
}

export function getActiveAutoOrderPreset(state: BusinessState): AutoOrderPresetId | null {
  for (const preset of AUTO_ORDER_PRESETS) {
    const presetRules = getPresetRuleMap(state, preset);
    const matches =
      state.autoOrderRules.length === INGREDIENTS.length &&
      state.autoOrderRules.every((rule) => {
        const expected = presetRules.get(rule.ingredientId);
        return (
          expected !== undefined &&
          expected.enabled === rule.enabled &&
          expected.reorderPoint === rule.reorderPoint &&
          expected.orderQuantity === rule.orderQuantity
        );
      });
    if (matches) return preset.id;
  }
  return null;
}

function getExpiringSoonIngredients(state: BusinessState): Set<IngredientId> {
  const deadline = state.day + EXPIRY_POLICY.soonDays;
  const expiringSoon = new Set<IngredientId>();
  for (const batch of state.ingredientBatches) {
    if (batch.quantity > 0 && batch.expiresOn >= state.day && batch.expiresOn <= deadline) {
      expiringSoon.add(batch.ingredientId);
    }
  }
  return expiringSoon;
}

export function isMenuDiscounted(state: BusinessState, menu: MenuItem): boolean {
  if (!state.discountExpiring && !isAutoManageActive(state)) return false;
  const expiringSoon = getExpiringSoonIngredients(state);
  return menu.recipe.some((part) => expiringSoon.has(part.ingredientId));
}

export function getEffectiveMenuPrice(state: BusinessState, menu: MenuItem): number {
  if (!isMenuDiscounted(state, menu)) return menu.price;
  return Math.round(menu.price * (1 - EXPIRY_POLICY.discountRate) * 100) / 100;
}

export function setExpiryResponse(
  state: BusinessState,
  patch: { discountExpiring?: boolean; emergencyMenuAdjust?: boolean },
): BusinessState {
  const discountExpiring = patch.discountExpiring ?? state.discountExpiring;
  const emergencyMenuAdjust = patch.emergencyMenuAdjust ?? state.emergencyMenuAdjust;
  const valid =
    typeof discountExpiring === "boolean" &&
    typeof emergencyMenuAdjust === "boolean" &&
    (discountExpiring !== state.discountExpiring || emergencyMenuAdjust !== state.emergencyMenuAdjust);
  if (!valid) return state;
  return { ...state, discountExpiring, emergencyMenuAdjust };
}

function getEmployeeProductivity(employee: Employee): number {
  const skill = clamp(employee.skill, 0, 100);
  const satisfaction = clamp(employee.satisfaction, 0, 100);
  return (0.5 + skill / 100) * (0.75 + satisfaction / 280);
}

export function getFairWage(employee: Pick<Employee, "role" | "skill">): number {
  const role = getStaffRole(employee.role);
  return Math.round(role.baseWage * (0.7 + (clamp(employee.skill, 0, 100) / 100) * 0.6) * 10) / 10;
}

function createEmployee(state: BusinessState, role: StaffRole): Employee {
  const roleDefinition = getStaffRole(role);
  const usedNames = new Set(state.employees.map((employee) => employee.name));
  const name = STAFF_NAMES.find((candidate) => !usedNames.has(candidate)) ?? `직원 ${state.employees.length + 1}`;
  let sequence = state.employees.length + 1;
  let id = `employee-${state.day}-${sequence}`;
  while (state.employees.some((employee) => employee.id === id)) {
    sequence += 1;
    id = `employee-${state.day}-${sequence}`;
  }
  return {
    id,
    name,
    role,
    skill: STAFF_POLICY.newHireSkill,
    dailyWage: roleDefinition.baseWage,
    satisfaction: STAFF_POLICY.startingSatisfaction,
  };
}

function getRoleCapacity(state: BusinessState, role: StaffRole): number {
  const definition = getStaffRole(role);
  const total = state.employees
    .filter((employee) => employee.role === role)
    .reduce((sum, employee) => sum + definition.capacityPerDay * getEmployeeProductivity(employee), 0);
  return Math.round(total);
}

export function getServiceCapacity(state: BusinessState): number {
  return Math.round(getRoleCapacity(state, "service") * getIndustryModule(state.businessType).serviceCapacityMultiplier);
}

export function getServiceScore(state: BusinessState): number {
  const serviceStaff = state.employees.filter((employee) => employee.role === "service");
  if (serviceStaff.length === 0) return 0;
  const total = serviceStaff.reduce(
    (sum, employee) => sum + employee.skill * 0.4 + employee.satisfaction * 0.6,
    0,
  );
  return Math.round(total / serviceStaff.length);
}

export function changeStaff(state: BusinessState, delta: number): BusinessState {
  if (!Number.isFinite(delta)) return state;
  const nextStaff = clamp(state.staff + Math.trunc(delta), 1, STAFF_POLICY.maxStaff);
  if (nextStaff === state.staff) return state;
  if (nextStaff > state.staff) {
    const role = getStaffRole("service");
    const hires = nextStaff - state.staff;
    const hiringBill = hires * role.hiringCost;
    if (hiringBill > state.cash) return state;
    let employees = [...state.employees];
    let cash = state.cash;
    for (let i = 0; i < hires; i += 1) {
      employees = [...employees, createEmployee({ ...state, employees, cash }, "service")];
      cash -= role.hiringCost;
    }
    return { ...state, staff: nextStaff, employees, cash };
  }
  const removeCount = state.staff - nextStaff;
  const employees = [...state.employees];
  for (let i = 0; i < removeCount; i += 1) {
    let index = employees.map((employee) => employee.role).lastIndexOf("service");
    if (index < 0) index = employees.length - 1;
    if (index >= 0) employees.splice(index, 1);
  }
  return { ...state, staff: nextStaff, employees };
}

export function hireEmployee(
  state: BusinessState,
  role: StaffRole,
): { state: BusinessState; employee: Employee | null; reason?: string } {
  const roleDefinition = STAFF_ROLES.find((item) => item.id === role);
  if (!roleDefinition) return { state, employee: null, reason: "알 수 없는 직무입니다." };
  if (state.employees.length >= STAFF_POLICY.maxStaff) {
    return { state, employee: null, reason: `직원은 최대 ${STAFF_POLICY.maxStaff}명까지 고용할 수 있습니다.` };
  }
  if (state.cash < roleDefinition.hiringCost) {
    return { state, employee: null, reason: "채용 비용이 부족합니다." };
  }
  const employee = createEmployee(state, role);
  return {
    state: {
      ...state,
      cash: state.cash - roleDefinition.hiringCost,
      staff: state.employees.length + 1,
      employees: [...state.employees, employee],
    },
    employee,
  };
}

export function dismissEmployee(
  state: BusinessState,
  employeeId: string,
): { state: BusinessState; dismissed: boolean; reason?: string } {
  const employee = state.employees.find((item) => item.id === employeeId);
  if (!employee) return { state, dismissed: false, reason: "직원을 찾을 수 없습니다." };
  if (state.employees.length <= 1) {
    return { state, dismissed: false, reason: "직원은 최소 한 명은 남아야 합니다." };
  }
  const employees = state.employees.filter((item) => item.id !== employeeId);
  return { state: { ...state, employees, staff: employees.length }, dismissed: true };
}

export function setEmployeeWage(state: BusinessState, employeeId: string, wage: number): BusinessState {
  const employee = state.employees.find((item) => item.id === employeeId);
  if (!employee || !Number.isFinite(wage)) return state;
  const roleDefinition = getStaffRole(employee.role);
  const dailyWage = clamp(Math.round(wage), roleDefinition.minWage, roleDefinition.maxWage);
  if (dailyWage === employee.dailyWage) return state;
  return {
    ...state,
    employees: state.employees.map((item) =>
      item.id === employeeId ? { ...item, dailyWage } : item,
    ),
  };
}

export function trainEmployee(
  state: BusinessState,
  employeeId: string,
): { state: BusinessState; trained: boolean; reason?: string } {
  const employee = state.employees.find((item) => item.id === employeeId);
  if (!employee) return { state, trained: false, reason: "직원을 찾을 수 없습니다." };
  if (employee.skill >= 100) return { state, trained: false, reason: "이미 최고 숙련도입니다." };
  if (state.cash < STAFF_POLICY.trainingCost) {
    return { state, trained: false, reason: "교육 비용이 부족합니다." };
  }
  const skill = Math.min(100, Math.round((employee.skill + STAFF_POLICY.trainingSkillGain) * 10) / 10);
  return {
    state: {
      ...state,
      cash: state.cash - STAFF_POLICY.trainingCost,
      employees: state.employees.map((item) => (item.id === employeeId ? { ...item, skill } : item)),
    },
    trained: true,
  };
}

export function cleanStore(state: BusinessState): { state: BusinessState; cleaned: boolean; reason?: string } {
  if (state.hygiene >= 100) return { state, cleaned: false, reason: "매장이 이미 깨끗합니다." };
  if (state.cash < HYGIENE_POLICY.cleaningCost) {
    return { state, cleaned: false, reason: "청소 비용이 부족합니다." };
  }
  const hygiene = clamp(Math.round((state.hygiene + HYGIENE_POLICY.cleaningGain) * 10) / 10, 0, 100);
  return {
    state: { ...state, cash: state.cash - HYGIENE_POLICY.cleaningCost, hygiene },
    cleaned: true,
  };
}

export function getDistrict(state: BusinessState): DistrictDefinition {
  const district = DISTRICTS.find((item) => item.id === state.districtId);
  if (!district) throw new Error(`알 수 없는 상권: ${state.districtId}`);
  return district;
}

function calculateCompetitorPrice(day: number, district: DistrictDefinition): number {
  const basePrice = clamp(14 + Math.sin(day * 0.22) * 0.8, 12, 16);
  return Math.round(clamp(basePrice * district.spendingPower, 8, 30) * 100) / 100;
}

function calculateModuleCompetitorPrice(day: number, district: DistrictDefinition, businessType: BusinessTypeId): number {
  const multiplier = getIndustryModule(businessType).competitorPriceMultiplier;
  return Math.round(calculateCompetitorPrice(day, district) * multiplier * 100) / 100;
}

export function moveDistrict(
  state: BusinessState,
  districtId: DistrictId,
): { state: BusinessState; moved: boolean; reason?: string } {
  const district = DISTRICTS.find((item) => item.id === districtId);
  if (!district) return { state, moved: false, reason: "알 수 없는 상권입니다." };
  if (district.id === state.districtId) return { state, moved: false, reason: "이미 이 상권에 있어." };
  if (state.cash < DISTRICT_POLICY.movingCost) {
    return { state, moved: false, reason: "상권 이전 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - DISTRICT_POLICY.movingCost,
      districtId: district.id,
      competitorPrice: calculateModuleCompetitorPrice(state.day, district, state.businessType),
    },
    moved: true,
  };
}

export function getKitchenEquipment(state: BusinessState): KitchenEquipment {
  const equipment = KITCHEN_EQUIPMENT.find((item) => item.level === state.kitchenLevel);
  if (!equipment) throw new Error(`알 수 없는 주방 설비: ${state.kitchenLevel}`);
  return equipment;
}

export function getKitchenCapacity(state: BusinessState): number {
  const base = getKitchenEquipment(state).capacityMinutes + getRoleCapacity(state, "kitchen");
  return Math.round(base * getIndustryModule(state.businessType).kitchenCapacityMultiplier);
}

export function upgradeKitchen(state: BusinessState): { state: BusinessState; upgraded: boolean; reason?: string } {
  const current = getKitchenEquipment(state);
  const next = KITCHEN_EQUIPMENT.find((item) => item.level === current.level + 1);
  if (!next) return { state, upgraded: false, reason: "주방 설비가 이미 최고 단계입니다." };
  if (state.cash < next.upgradeCost) {
    return { state, upgraded: false, reason: "주방 설비 업그레이드 비용이 부족합니다." };
  }
  return {
    state: { ...state, kitchenLevel: next.level, cash: state.cash - next.upgradeCost },
    upgraded: true,
  };
}

export function getSeatUpgrade(state: BusinessState): SeatUpgrade {
  const upgrade = SEAT_UPGRADES.find((item) => item.level === state.seatLevel);
  if (!upgrade) throw new Error(`알 수 없는 좌석 단계: ${state.seatLevel}`);
  return upgrade;
}

export function getSeatCapacity(state: BusinessState): number {
  const base = getSeatUpgrade(state).seats * SEAT_POLICY.turnsPerDay;
  return Math.round(base * getIndustryModule(state.businessType).seatCapacityMultiplier);
}

export function upgradeSeats(state: BusinessState): { state: BusinessState; upgraded: boolean; reason?: string } {
  const current = getSeatUpgrade(state);
  const next = SEAT_UPGRADES.find((item) => item.level === current.level + 1);
  if (!next) return { state, upgraded: false, reason: "좌석이 이미 최고 단계입니다." };
  if (state.cash < next.upgradeCost) {
    return { state, upgraded: false, reason: "좌석 확장 비용이 부족합니다." };
  }
  return {
    state: { ...state, seatLevel: next.level, cash: state.cash - next.upgradeCost },
    upgraded: true,
  };
}

export function getInteriorUpgrade(state: BusinessState): InteriorUpgrade {
  const upgrade = INTERIOR_UPGRADES.find((item) => item.level === state.interiorLevel);
  if (!upgrade) throw new Error(`알 수 없는 인테리어 단계: ${state.interiorLevel}`);
  return upgrade;
}

export function upgradeInterior(state: BusinessState): { state: BusinessState; upgraded: boolean; reason?: string } {
  const current = getInteriorUpgrade(state);
  const next = INTERIOR_UPGRADES.find((item) => item.level === current.level + 1);
  if (!next) return { state, upgraded: false, reason: "인테리어가 이미 최고 단계입니다." };
  if (state.cash < next.upgradeCost) {
    return { state, upgraded: false, reason: "인테리어 개선 비용이 부족합니다." };
  }
  return {
    state: { ...state, interiorLevel: next.level, cash: state.cash - next.upgradeCost },
    upgraded: true,
  };
}

function findStoreGrade(reputation: number): StoreGrade {
  const clamped = clamp(reputation, 0, 100);
  const matched = STORE_GRADES.filter((item) => clamped >= item.minReputation);
  const grade = matched[matched.length - 1] ?? STORE_GRADES[0];
  if (!grade) throw new Error("매장 등급 기준이 없습니다.");
  return grade;
}

function withModuleGrade(businessType: BusinessTypeId, grade: StoreGrade): StoreGrade {
  const module = getIndustryModule(businessType);
  return { ...grade, name: module.gradeNames[grade.level - 1] ?? grade.name };
}

export function getStoreGrade(state: BusinessState): StoreGrade {
  return withModuleGrade(state.businessType, findStoreGrade(state.reputation));
}

export function getNextStoreGrade(state: BusinessState): StoreGrade | null {
  const current = findStoreGrade(state.reputation);
  const next = STORE_GRADES.find((item) => item.level === current.level + 1);
  return next ? withModuleGrade(state.businessType, next) : null;
}

export function getBrandAverageRating(state: BusinessState): number {
  if (state.brandReviewCount <= 0) return 0;
  return Math.round((state.brandRatingTotal / state.brandReviewCount) * 10) / 10;
}

export function getLogisticsLevel(state: BusinessState): LogisticsLevel {
  const level = state.headquarters.established ? state.headquarters.logisticsLevel : 0;
  const matched = LOGISTICS_LEVELS.find((item) => item.level === level);
  if (!matched) throw new Error(`알 수 없는 물류 단계: ${level}`);
  return matched;
}

export function getPurchaseDiscount(state: BusinessState): number {
  return getLogisticsLevel(state).purchaseDiscount;
}

export function getIngredientCapacity(state: BusinessState, definition: IngredientDefinition): number {
  const bonus = getLogisticsLevel(state).capacityBonus;
  return Math.round(definition.capacity * (1 + bonus));
}

export function establishHeadquarters(
  state: BusinessState,
): { state: BusinessState; established: boolean; reason?: string } {
  if (state.headquarters.established) return { state, established: false, reason: "이미 본사가 있습니다." };
  if (!state.secondBranch) {
    return { state, established: false, reason: "두 번째 매장을 먼저 열어야 본사를 설립할 수 있습니다." };
  }
  if (state.cash < HEADQUARTERS_POLICY.openingCost) {
    return { state, established: false, reason: "본사 설립 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - HEADQUARTERS_POLICY.openingCost,
      headquarters: { established: true, logisticsLevel: 0 },
    },
    established: true,
  };
}

export function upgradeLogistics(
  state: BusinessState,
): { state: BusinessState; upgraded: boolean; reason?: string } {
  if (!state.headquarters.established) {
    return { state, upgraded: false, reason: "본사를 먼저 설립해 주세요." };
  }
  const current = getLogisticsLevel(state);
  const next = LOGISTICS_LEVELS.find((item) => item.level === current.level + 1);
  if (!next) return { state, upgraded: false, reason: "물류 시설이 이미 최고 단계입니다." };
  if (state.cash < next.upgradeCost) {
    return { state, upgraded: false, reason: "물류 투자 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - next.upgradeCost,
      headquarters: { ...state.headquarters, logisticsLevel: next.level },
    },
    upgraded: true,
  };
}

export function getFranchiseDailyRevenue(state: BusinessState, districtId: DistrictId): number {
  const district = DISTRICTS.find((item) => item.id === districtId);
  if (!district) throw new Error(`알 수 없는 상권: ${districtId}`);
  const trafficFactor = district.footTraffic / district.competition;
  const brandFactor = 0.75 + clamp(state.reputation, 0, 100) / 200;
  return Math.round(FRANCHISE_POLICY.baseDailyRevenue * trafficFactor * district.spendingPower * brandFactor);
}

export function establishFranchise(
  state: BusinessState,
): { state: BusinessState; established: boolean; reason?: string } {
  if (state.franchise.established) {
    return { state, established: false, reason: "이미 프랜차이즈를 운영 중입니다." };
  }
  if (!state.headquarters.established) {
    return { state, established: false, reason: "본사를 먼저 설립해 주세요." };
  }
  if (state.cash < FRANCHISE_POLICY.openingCost) {
    return { state, established: false, reason: "프랜차이즈 설립 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - FRANCHISE_POLICY.openingCost,
      franchise: { ...state.franchise, established: true },
    },
    established: true,
  };
}

export function recruitFranchisee(
  state: BusinessState,
  districtId: DistrictId,
): { state: BusinessState; recruited: boolean; franchisee?: FranchiseeState; reason?: string } {
  if (!state.franchise.established) {
    return { state, recruited: false, reason: "프랜차이즈를 먼저 설립해 주세요." };
  }
  const district = DISTRICTS.find((item) => item.id === districtId);
  if (!district) return { state, recruited: false, reason: "알 수 없는 상권입니다." };
  if (state.reputation < FRANCHISE_POLICY.minReputation) {
    return { state, recruited: false, reason: "브랜드 평판이 낮아 가맹점을 모집할 수 없습니다." };
  }
  if (state.franchise.franchisees.length >= FRANCHISE_POLICY.maxFranchisees) {
    return {
      state,
      recruited: false,
      reason: `가맹점은 최대 ${FRANCHISE_POLICY.maxFranchisees}곳까지 운영할 수 있습니다.`,
    };
  }
  if (state.cash < FRANCHISE_POLICY.recruitingCost) {
    return { state, recruited: false, reason: "가맹점 모집 비용이 부족합니다." };
  }
  let sequence = state.franchise.franchisees.length + 1;
  let id = `franchise-${sequence}`;
  while (state.franchise.franchisees.some((item) => item.id === id)) {
    sequence += 1;
    id = `franchise-${sequence}`;
  }
  const franchisee: FranchiseeState = {
    id,
    name: `${district.name} ${sequence}호 가맹점`,
    districtId: district.id,
    joinedOn: state.day,
    satisfaction: FRANCHISE_POLICY.startingSatisfaction,
    totalRoyalties: 0,
    lastRoyalty: 0,
  };
  return {
    state: {
      ...state,
      cash: state.cash - FRANCHISE_POLICY.recruitingCost + FRANCHISE_POLICY.franchiseFee,
      franchise: {
        ...state.franchise,
        franchisees: [...state.franchise.franchisees, franchisee],
        totalFees: state.franchise.totalFees + FRANCHISE_POLICY.franchiseFee,
        totalRecruitingCosts: state.franchise.totalRecruitingCosts + FRANCHISE_POLICY.recruitingCost,
      },
    },
    recruited: true,
    franchisee,
  };
}

export function setRoyaltyRate(
  state: BusinessState,
  rate: number,
): { state: BusinessState; updated: boolean; reason?: string } {
  if (!state.franchise.established) {
    return { state, updated: false, reason: "프랜차이즈를 먼저 설립해 주세요." };
  }
  if (!Number.isFinite(rate)) {
    return { state, updated: false, reason: "로열티 비율이 올바르지 않습니다." };
  }
  const royaltyRate =
    Math.round(clamp(rate, FRANCHISE_POLICY.minRoyaltyRate, FRANCHISE_POLICY.maxRoyaltyRate) * 100) / 100;
  return {
    state: { ...state, franchise: { ...state.franchise, royaltyRate } },
    updated: true,
  };
}

export function terminateFranchisee(
  state: BusinessState,
  franchiseeId: string,
): { state: BusinessState; terminated: boolean; reason?: string } {
  const target = state.franchise.franchisees.find((item) => item.id === franchiseeId);
  if (!state.franchise.established || !target) {
    return { state, terminated: false, reason: "가맹점을 찾을 수 없습니다." };
  }
  return {
    state: {
      ...state,
      franchise: {
        ...state.franchise,
        franchisees: state.franchise.franchisees.filter((item) => item.id !== franchiseeId),
      },
    },
    terminated: true,
  };
}

export function getCreditLimit(state: BusinessState): number {
  return (
    FINANCE_POLICY.baseCreditLimit +
    clamp(state.reputation, 0, 100) * FINANCE_POLICY.creditLimitPerReputation
  );
}

export function takeLoan(
  state: BusinessState,
  amount: number,
): { state: BusinessState; taken: boolean; reason?: string } {
  if (state.finance.loan) {
    return { state, taken: false, reason: "이미 대출이 있습니다. 먼저 상환해 주세요." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { state, taken: false, reason: "대출 금액이 올바르지 않습니다." };
  }
  const principal = Math.round(amount * 100) / 100;
  if (principal < FINANCE_POLICY.minLoan) {
    return { state, taken: false, reason: `최소 대출 금액은 ${FINANCE_POLICY.minLoan * 1_000}원입니다.` };
  }
  const limit = getCreditLimit(state);
  if (principal > limit) {
    return { state, taken: false, reason: "대출 한도를 초과했습니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash + principal,
      finance: {
        ...state.finance,
        loan: { principal, dailyInterestRate: getLoanDailyInterestRate(state), borrowedOn: state.day },
        totalBorrowed: Math.round((state.finance.totalBorrowed + principal) * 100) / 100,
      },
    },
    taken: true,
  };
}

export function repayLoan(
  state: BusinessState,
  amount: number,
): { state: BusinessState; repaid: number; reason?: string } {
  if (!state.finance.loan) {
    return { state, repaid: 0, reason: "상환할 대출이 없습니다." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { state, repaid: 0, reason: "상환 금액이 올바르지 않습니다." };
  }
  const requested = Math.round(amount * 100) / 100;
  const availableCash = Math.max(0, state.cash);
  const repaid = Math.min(requested, state.finance.loan.principal, availableCash);
  if (repaid <= 0) {
    return { state, repaid: 0, reason: "상환할 현금이 부족합니다." };
  }
  const remaining = Math.round((state.finance.loan.principal - repaid) * 100) / 100;
  return {
    state: {
      ...state,
      cash: Math.round((state.cash - repaid) * 100) / 100,
      finance: {
        ...state.finance,
        loan: remaining > 0.005 ? { ...state.finance.loan, principal: remaining } : null,
        totalRepaid: Math.round((state.finance.totalRepaid + repaid) * 100) / 100,
      },
    },
    repaid,
  };
}

export function setAutoRepay(
  state: BusinessState,
  enabled: boolean,
): { state: BusinessState; updated: boolean; reason?: string } {
  if (typeof enabled !== "boolean") {
    return { state, updated: false, reason: "자동 상환 설정이 올바르지 않습니다." };
  }
  return { state: { ...state, finance: { ...state.finance, autoRepay: enabled } }, updated: true };
}

function formatWon(value: number): string {
  return `${Math.round(value * 1_000).toLocaleString("ko-KR")}원`;
}

function estimateStoreFixedCost(store: BusinessState): number {
  const baseWages =
    store.employees.reduce((sum, employee) => sum + employee.dailyWage, 0) +
    (store.manager ? store.manager.dailyWage : 0);
  const wages = baseWages * getLaborCostMultiplier(store.macro);
  const rent = getDistrict(store).dailyRent;
  const utilities = Math.round(
    ECONOMY.dailyUtilities * getIndustryModule(store.businessType).utilitiesMultiplier,
  );
  return wages + rent + utilities;
}

export function getEstimatedDailyFixedCost(state: BusinessState): number {
  let total = estimateStoreFixedCost(state);
  if (state.secondBranch) total += estimateStoreFixedCost(state.secondBranch);
  if (state.finance.loan) total += state.finance.loan.principal * getLoanDailyInterestRate(state);
  return Math.round(total * 100) / 100;
}

export function getFinancialHealth(state: BusinessState): FinancialHealth {
  const cash = state.cash;
  const dailyFixedCost = getEstimatedDailyFixedCost(state);
  const coverage =
    dailyFixedCost > 0 ? Math.round((Math.max(0, cash) / dailyFixedCost) * 10) / 10 : 0;
  const maxDays = BANKRUPTCY_POLICY.maxNegativeCashDays;

  if (state.closedOn !== null) {
    return {
      level: "closed",
      label: "폐업",
      message: `제 ${state.closedOn}일 영업을 끝으로 현금이 ${maxDays}일 연속 마이너스가 되어 폐업했어.`,
      cash,
      dailyFixedCost,
      fixedCostCoverageDays: 0,
      negativeCashDays: state.cashShortageDays,
      remainingNegativeDays: 0,
    };
  }
  if (cash < 0) {
    const remaining = Math.max(0, maxDays - state.cashShortageDays);
    const streakText =
      state.cashShortageDays > 0
        ? `현금이 ${state.cashShortageDays}일 연속 마이너스야. `
        : "현금이 마이너스야. ";
    return {
      level: "critical",
      label: remaining > 0 ? `폐업 위험 · ${remaining}일 남음` : "폐업 위험",
      message: `${streakText}${remaining}일 더 마이너스가 이어지면 폐업해. 대출이나 고정비 절감으로 바로 현금을 늘려.`,
      cash,
      dailyFixedCost,
      fixedCostCoverageDays: 0,
      negativeCashDays: state.cashShortageDays,
      remainingNegativeDays: remaining,
    };
  }
  if (cash < dailyFixedCost * BANKRUPTCY_POLICY.warningFixedCostDays) {
    return {
      level: "warning",
      label: "자금 부족",
      message: `현금이 하루 고정비(${formatWon(dailyFixedCost)})보다 적어. 다음 영업일 지출을 감당하지 못하면 현금이 마이너스로 떨어질 수 있어.`,
      cash,
      dailyFixedCost,
      fixedCostCoverageDays: coverage,
      negativeCashDays: 0,
      remainingNegativeDays: maxDays,
    };
  }
  if (cash < dailyFixedCost * BANKRUPTCY_POLICY.cautionFixedCostDays) {
    return {
      level: "caution",
      label: "현금 주의",
      message: `현금이 고정비 ${BANKRUPTCY_POLICY.cautionFixedCostDays}일분 미만이야. 지출을 늘리기 전에 현금 여유를 더 만들어 둬.`,
      cash,
      dailyFixedCost,
      fixedCostCoverageDays: coverage,
      negativeCashDays: 0,
      remainingNegativeDays: maxDays,
    };
  }
  return {
    level: "healthy",
    label: "안정 운영",
    message: `현금이 고정비 ${coverage.toFixed(1)}일분 있어. 지금은 자금 위험이 낮아.`,
    cash,
    dailyFixedCost,
    fixedCostCoverageDays: coverage,
    negativeCashDays: 0,
    remainingNegativeDays: maxDays,
  };
}

export function getRecoveryAdvice(state: BusinessState): RecoveryTip[] {
  if (state.closedOn !== null) {
    return [
      {
        id: "prepare-loan",
        title: "현금이 마이너스가 되기 전에 대출 활용",
        detail: "현금이 0원 아래로 내려가기 전에 대출 한도와 하루 이자를 확인하고 운전 자금을 확보해.",
      },
      {
        id: "cut-fixed",
        title: "고정비와 자동 발주부터 줄이기",
        detail: "당장 현금이 부족하면 매니저·직원 수와 자동 발주를 줄이고, 임박 재료 할인으로 폐기 손실을 막아.",
      },
      {
        id: "check-loss",
        title: "매일 보고서에서 적자 원인 확인",
        detail: "일일 보고서의 매출·재료비·인건비·임대료를 비교해 가격, 메뉴, 직원 수를 조정해.",
      },
    ];
  }
  const health = getFinancialHealth(state);
  const risk = health.level === "critical" || health.level === "warning" || health.level === "caution";
  const latest = state.history[0];
  const tips: RecoveryTip[] = [];
  if (risk) {
    if (!state.finance.loan) {
      const limit = getCreditLimit(state);
      if (limit >= FINANCE_POLICY.minLoan) {
        const dailyRate = getLoanDailyInterestRate(state);
        tips.push({
          id: "loan",
          title: "대출로 운전 자금 확보",
          detail: `대출 한도는 ${formatWon(limit)}이고 하루 이자율은 ${(dailyRate * 100).toFixed(3)}%야. 대출을 받아 현금이 마이너스로 가는 것을 먼저 막아.`,
          targetId: "financePanel",
          actionLabel: "대출 확인",
        });
      }
    } else if (state.finance.autoRepay) {
      tips.push({
        id: "auto-repay",
        title: "자동 상환 잠시 끄기",
        detail: "현금이 부족할 때 자동 상환을 켜 두면 현금이 회복되자마자 다시 줄 수 있어. 자금이 안정될 때까지 자동 상환을 꺼 둬.",
        targetId: "financePanel",
        actionLabel: "상환 설정",
      });
    }
    if (state.manager) {
      tips.push({
        id: "manager",
        title: "매니저 급여 줄이기",
        detail: `매니저 하루 급여는 ${formatWon(state.manager.dailyWage)}이야. 위기를 넘길 때는 해고해서 고정비를 낮출 수 있어.`,
        targetId: "managerPanel",
        actionLabel: "매니저 관리",
      });
    }
    if (state.employees.length > 1) {
      const wageSum = state.employees.reduce((sum, employee) => sum + employee.dailyWage, 0);
      tips.push({
        id: "staff",
        title: "직원 수와 급여 점검",
        detail: `직원 ${state.employees.length}명의 하루 급여는 ${formatWon(wageSum)}이야. 최소 1명까지 줄일 수 있으니 손님 수에 비해 많으면 해고하거나 급여를 낮춰.`,
        targetId: "staffList",
        actionLabel: "직원 관리",
      });
    }
    if (state.autoOrderRules.some((rule) => rule.enabled)) {
      tips.push({
        id: "auto-order",
        title: "자동 발주 잠시 끄기",
        detail: "자동 발주는 영업 시작 전에 현금을 먼저 써. 현금이 부족할 때는 자동 발주를 끄고 꼭 필요한 재료만 소량 구매해.",
        targetId: "ingredientList",
        actionLabel: "재고 관리",
      });
    }
    const hasExpiring = state.ingredientBatches.some(
      (batch) => batch.quantity > 0 && batch.expiresOn <= state.day + EXPIRY_POLICY.soonDays,
    );
    if (hasExpiring && !state.discountExpiring && !isAutoManageActive(state)) {
      tips.push({
        id: "expiry",
        title: "임박 재료 할인 켜기",
        detail: "오늘·내일 만료되는 재료를 할인 판매하면 폐기 손실과 위생 하락을 줄일 수 있어.",
        targetId: "discountExpiring",
        actionLabel: "할인 설정",
      });
    }
    if (state.hygiene < HYGIENE_POLICY.lowThreshold) {
      tips.push({
        id: "hygiene",
        title: "매장 청소하기",
        detail: `위생이 ${state.hygiene.toFixed(1)}점이라 리뷰와 평판이 내려갈 수 있어. 청소로 위생을 올리고 손님을 지켜.`,
        targetId: "cleanStore",
        actionLabel: "매장 청소",
      });
    }
    const unavailableMenus = state.menus.filter((menu) => !canPrepareMenu(state, menu)).length;
    if (unavailableMenus > 0) {
      tips.push({
        id: "stock",
        title: "팔 수 있는 메뉴부터 채우기",
        detail: `재료가 부족해 팔 수 없는 메뉴가 ${unavailableMenus}개 있어. 남은 재료로 만들 수 있는 메뉴를 먼저 팔거나 부족한 재료를 소량 구매해.`,
        targetId: "ingredientList",
        actionLabel: "재료 확인",
      });
    }
  }
  if (latest && latest.netProfit < 0) {
    tips.push({
      id: "loss",
      title: "적자 원인 점검",
      detail: `제 ${latest.day}일 영업은 매출 ${formatWon(latest.revenue)}, 순이익 ${formatWon(latest.netProfit)}이었어. 재료비·인건비·임대료 중 큰 항목을 줄이거나 가격을 조정해.`,
      targetId: "reportList",
      actionLabel: "보고서 보기",
    });
  } else if (risk && state.menus.length > 0) {
    const averagePrice =
      state.menus.reduce((sum, menu) => sum + getEffectiveMenuPrice(state, menu), 0) / state.menus.length;
    if (averagePrice > state.competitorPrice * 1.1) {
      tips.push({
        id: "price",
        title: "가격 경쟁력 점검",
        detail: `평균 판매가가 경쟁 가격(${formatWon(state.competitorPrice)})보다 높아. 손님이 줄 수 있으니 인기 메뉴 중심으로 가격을 조정해.`,
        targetId: "menuList",
        actionLabel: "메뉴 관리",
      });
    }
  }
  return tips;
}

interface GoalDefinition {
  id: string;
  getTitle(state: BusinessState): string;
  getDescription(state: BusinessState): string;
  getTarget(state: BusinessState): number;
  getCurrent(state: BusinessState): number;
  formatValue(current: number, target: number, completed: boolean): string;
}

function earlyRevenueTarget(state: BusinessState): number {
  const raw =
    getBusinessType(state.businessType).startingCash * GOAL_POLICY.earlyRevenueStartingCashShare;
  return Math.max(100, Math.round(raw / 100) * 100);
}

const BUSINESS_GOALS: readonly GoalDefinition[] = [
  {
    id: "first-sale",
    getTitle: () => "첫 영업 완료",
    getDescription: () => "하루 영업을 마치고 첫 손님과 매출을 만들어 봐.",
    getTarget: () => 1,
    getCurrent: (state) => Math.max(0, state.day - 1),
    formatValue: (current, target) => `${Math.min(current, target)} / ${target}일`,
  },
  {
    id: "revenue-early",
    getTitle: (state) => `초반 매출 ${formatWon(earlyRevenueTarget(state))}`,
    getDescription: () =>
      `시작 자금의 ${Math.round(GOAL_POLICY.earlyRevenueStartingCashShare * 100)}%만큼 매출을 올려 초반 운영을 안정시켜 봐.`,
    getTarget: (state) => earlyRevenueTarget(state),
    getCurrent: (state) => state.totalRevenue,
    formatValue: (current, target) => `${formatWon(Math.min(current, target))} / ${formatWon(target)}`,
  },
  {
    id: "reviews-8",
    getTitle: () => `고객 리뷰 ${GOAL_POLICY.earlyReviewTarget}개 모으기`,
    getDescription: () =>
      `위생과 서비스를 챙겨 손님 리뷰를 ${GOAL_POLICY.earlyReviewTarget}개까지 모아.`,
    getTarget: () => GOAL_POLICY.earlyReviewTarget,
    getCurrent: (state) => state.brandReviewCount,
    formatValue: (current, target) => `${Math.min(current, target)}개 / ${target}개`,
  },
  {
    id: "second-store",
    getTitle: () => "두 번째 매장 개설",
    getDescription: () => "현금을 모아 다른 상권에 두 번째 매장을 열어.",
    getTarget: () => 1,
    getCurrent: (state) => (state.secondBranch ? 1 : 0),
    formatValue: (_current, _target, completed) => (completed ? "개설 완료" : "미개설"),
  },
  {
    id: "headquarters",
    getTitle: () => "본사 설립",
    getDescription: () => "두 번째 매장을 연 뒤 본사를 세워 물류와 공동 구매를 시작해.",
    getTarget: () => 1,
    getCurrent: (state) => (state.headquarters.established ? 1 : 0),
    formatValue: (_current, _target, completed) => (completed ? "설립 완료" : "미설립"),
  },
  {
    id: "franchise",
    getTitle: () => "프랜차이즈 설립",
    getDescription: () => "본사 설립 뒤 프랜차이즈를 시작해 로열티 수익을 만들어.",
    getTarget: () => 1,
    getCurrent: (state) => (state.franchise.established ? 1 : 0),
    formatValue: (_current, _target, completed) => (completed ? "설립 완료" : "미설립"),
  },
  {
    id: "expansion",
    getTitle: () => "기업 확장",
    getDescription: () => "자회사 1곳을 인수하거나 지역·국가 시장 1곳에 진출해.",
    getTarget: () => 1,
    getCurrent: (state) =>
      state.acquisition.subsidiaries.length +
      state.marketExpansion.regions.filter((region) => region.entered).length,
    formatValue: (current, target) => `${Math.min(current, target)} / ${target}곳`,
  },
];

export function getGoalProgress(state: BusinessState): GoalProgress[] {
  return BUSINESS_GOALS.map((goal) => {
    const target = goal.getTarget(state);
    const rawCurrent = Math.max(0, goal.getCurrent(state));
    const current = Math.min(rawCurrent, target);
    const completed = rawCurrent >= target;
    return {
      id: goal.id,
      title: goal.getTitle(state),
      description: goal.getDescription(state),
      current,
      target,
      completed,
      percent: target > 0 ? Math.round(Math.min(100, (rawCurrent / target) * 100)) : 100,
      valueLabel: goal.formatValue(rawCurrent, target, completed),
    };
  });
}

export interface DailyCheckItem {
  id: "stock" | "pricing";
  title: string;
  detail: string;
  done: boolean;
  actionLabel: string;
  targetId: string;
}

export function getDailyChecklist(state: BusinessState): DailyCheckItem[] {
  const hasMenus = state.menus.length > 0;
  const unavailableMenus = state.menus.filter((menu) => !canPrepareMenu(state, menu));
  const lowMarginMenus = state.menus.filter((menu) => menu.price <= getMenuCost(menu));
  return [
    {
      id: "stock",
      title: "재고 보충",
      detail: !hasMenus
        ? "판매할 메뉴가 없어요. 먼저 메뉴를 확인해 주세요."
        : unavailableMenus.length > 0
          ? `재료가 부족한 메뉴가 ${unavailableMenus.length}개 있어요. 재료를 채워 주세요.`
          : "모든 메뉴를 만들 재료가 충분해요.",
      done: hasMenus && unavailableMenus.length === 0,
      actionLabel: "재고 보기",
      targetId: "ingredientList",
    },
    {
      id: "pricing",
      title: "가격 확인",
      detail: !hasMenus
        ? "판매할 메뉴가 없어요. 먼저 메뉴를 확인해 주세요."
        : lowMarginMenus.length > 0
          ? `원가보다 싸게 파는 메뉴가 ${lowMarginMenus.length}개 있어요. 가격을 올려 보세요.`
          : "모든 메뉴를 원가보다 비싸게 팔고 있어요.",
      done: hasMenus && lowMarginMenus.length === 0,
      actionLabel: "메뉴 보기",
      targetId: "menuList",
    },
  ];
}

export type ExpansionFeatureId = "branch" | "hq" | "franchise" | "acquisition" | "region";

export interface ExpansionFeatureAccess {
  unlocked: boolean;
  requirement: string;
}

export function getExpansionAccess(state: BusinessState): Record<ExpansionFeatureId, ExpansionFeatureAccess> {
  const reviewGoal = getGoalProgress(state).find((goal) => goal.id === "reviews-8");
  const branchUnlocked = Boolean(reviewGoal?.completed) || state.secondBranch !== null;
  const headquartersUnlocked = state.secondBranch !== null;
  const companyUnlocked = state.headquarters.established;
  return {
    branch: {
      unlocked: branchUnlocked,
      requirement: reviewGoal
        ? `목표 '${reviewGoal.title}'를 달성하면 열려요.`
        : "고객 리뷰 목표를 달성하면 열려요.",
    },
    hq: { unlocked: headquartersUnlocked, requirement: "2호점을 열면 열려요." },
    franchise: { unlocked: companyUnlocked, requirement: "본사를 설립하면 열려요." },
    acquisition: { unlocked: companyUnlocked, requirement: "본사를 설립하면 열려요." },
    region: { unlocked: companyUnlocked, requirement: "본사를 설립하면 열려요." },
  };
}

export function isAutoManageActive(state: BusinessState): boolean {
  return state.manager !== null && state.autoManage;
}

export function hireManager(state: BusinessState): { state: BusinessState; hired: boolean; reason?: string } {
  if (state.manager) return { state, hired: false, reason: "이미 매니저가 있습니다." };
  if (state.cash < MANAGER_POLICY.hiringCost) {
    return { state, hired: false, reason: "매니저 고용 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - MANAGER_POLICY.hiringCost,
      manager: { name: MANAGER_POLICY.name, dailyWage: MANAGER_POLICY.dailyWage, hiredOn: state.day },
    },
    hired: true,
  };
}

export function dismissManager(state: BusinessState): { state: BusinessState; dismissed: boolean; reason?: string } {
  if (!state.manager) return { state, dismissed: false, reason: "고용된 매니저가 없습니다." };
  return { state: { ...state, manager: null, autoManage: false }, dismissed: true };
}

export function setAutoManage(
  state: BusinessState,
  enabled: boolean,
): { state: BusinessState; updated: boolean; reason?: string } {
  if (!state.manager) return { state, updated: false, reason: "매니저를 먼저 고용해 주세요." };
  if (typeof enabled !== "boolean") {
    return { state, updated: false, reason: "자동 운영 설정이 올바르지 않습니다." };
  }
  return { state: { ...state, autoManage: enabled }, updated: true };
}

function createSecondBranchState(state: BusinessState, district: DistrictDefinition): BusinessState {
  const base = createInitialState(state.businessType);
  const startDay = Math.max(1, state.day);
  const ingredientBatches = base.ingredientBatches.map((batch) => {
    const definition = getIngredientDefinition(batch.ingredientId);
    return {
      ...batch,
      id: `branch-${batch.id}`,
      purchasedOn: startDay,
      expiresOn: startDay + definition.shelfLifeDays - 1,
    };
  });
  return {
    ...base,
    businessName: SECOND_STORE_POLICY.name,
    businessType: state.businessType,
    macro: { ...state.macro },
    day: startDay,
    cash: 0,
    districtId: district.id,
    competitorPrice: calculateModuleCompetitorPrice(startDay, district, state.businessType),
    ingredientBatches,
    ingredients: summarizeBatches(ingredientBatches),
    autoOrderRules: base.autoOrderRules.map((rule) => ({ ...rule, enabled: true })),
    discountExpiring: true,
    emergencyMenuAdjust: true,
    history: [],
    totalRevenue: 0,
    totalNetProfit: 0,
    secondBranch: null,
  };
}

export function openSecondBranch(
  state: BusinessState,
  districtId: DistrictId = STARTING_DISTRICT_ID,
): { state: BusinessState; opened: boolean; reason?: string } {
  if (state.secondBranch) return { state, opened: false, reason: "이미 두 번째 매장이 있습니다." };
  const district = DISTRICTS.find((item) => item.id === districtId);
  if (!district) return { state, opened: false, reason: "알 수 없는 상권입니다." };
  if (state.cash < SECOND_STORE_POLICY.openingCost) {
    return { state, opened: false, reason: "두 번째 매장 개설 비용이 부족합니다." };
  }
  return {
    state: {
      ...state,
      cash: state.cash - SECOND_STORE_POLICY.openingCost,
      secondBranch: createSecondBranchState(state, district),
    },
    opened: true,
  };
}

export function buyIngredient(
  state: BusinessState,
  ingredientId: IngredientId,
  quantity: number = ECONOMY.purchaseBatch,
): PurchaseResult {
  const definition = getIngredientDefinition(ingredientId);
  const current = getStock(state, ingredientId);
  const reservedIncoming = state.supplierOrders
    .filter((order) => order.ingredientId === ingredientId && order.status === "pending")
    .reduce((sum, order) => sum + order.quantity, 0);
  const capacity = getIngredientCapacity(state, definition);
  const availableSpace = Math.max(0, capacity - current - reservedIncoming);
  const unitCost = definition.unitCost * (1 - getPurchaseDiscount(state));
  const affordable = Math.floor(state.cash / unitCost);
  const requestedQuantity = Number.isFinite(quantity) ? Math.max(0, Math.floor(quantity)) : 0;
  const purchased = Math.min(availableSpace, requestedQuantity, affordable);
  const cost = Math.round(purchased * unitCost * 100) / 100;
  if (purchased === 0) return { state, purchased: 0, cost: 0 };

  const batch: IngredientBatch = {
    id: `purchase-${state.day}-${ingredientId}-${state.ingredientBatches.length}`,
    ingredientId,
    quantity: purchased,
    purchasedOn: state.day,
    expiresOn: state.day + definition.shelfLifeDays - 1,
  };
  const ingredientBatches = [...state.ingredientBatches, batch];

  return {
    state: {
      ...state,
      cash: state.cash - cost,
      ingredientBatches,
      ingredients: summarizeBatches(ingredientBatches),
    },
    purchased,
    cost,
  };
}

export function placeSupplierOrder(
  state: BusinessState,
  ingredientId: IngredientId,
  quantity: number,
): { state: BusinessState; order: SupplierOrder | null; reason?: string } {
  const definition = getIngredientDefinition(ingredientId);
  const supplier = SUPPLIERS.find((item) => item.id === definition.supplierId);
  if (!supplier) return { state, order: null, reason: "공급업체를 찾을 수 없습니다." };

  if (!Number.isFinite(quantity)) {
    return { state, order: null, reason: "주문 수량이 올바르지 않습니다." };
  }
  const requested = Math.max(0, Math.floor(quantity));
  const pendingQuantity = state.supplierOrders
    .filter((order) => order.ingredientId === ingredientId && order.status === "pending")
    .reduce((sum, order) => sum + order.quantity, 0);
  const capacity = getIngredientCapacity(state, definition);
  const freeCapacity = Math.max(0, capacity - getStock(state, ingredientId) - pendingQuantity);
  const supplierState = state.suppliers.find((item) => item.supplierId === supplier.id);
  const listedPrice = supplierState?.unitPrice ?? supplier.unitPrice;
  const unitPrice = Math.round(listedPrice * (1 - getPurchaseDiscount(state)) * 100) / 100;
  const reliability = supplierState?.reliability ?? supplier.reliability;
  const affordable = Math.floor(state.cash / unitPrice);
  const orderedQuantity = Math.min(requested, freeCapacity, affordable);
  if (orderedQuantity <= 0) {
    return {
      state,
      order: null,
      reason: freeCapacity <= 0 ? "창고 공간이 부족합니다." : "주문할 수량이나 보유 현금이 부족합니다.",
    };
  }

  const totalCost = Math.round(orderedQuantity * unitPrice * 100) / 100;
  const supplierIndex = Math.max(0, SUPPLIERS.findIndex((item) => item.id === supplier.id));
  const delayDays = calculateDelayDays(reliability, supplierIndex, state.day);
  const deliveryDays = Math.max(1, supplier.deliveryDays - getLogisticsLevel(state).deliverySpeedup);
  const baseArrivesOn = state.day + deliveryDays;
  const order: SupplierOrder = {
    id: "order-" + state.day + "-" + ingredientId + "-" + (state.supplierOrders.length + 1),
    supplierId: supplier.id,
    ingredientId,
    quantity: orderedQuantity,
    unitPrice,
    totalCost,
    orderedOn: state.day,
    baseArrivesOn,
    delayDays,
    arrivesOn: baseArrivesOn + delayDays,
    status: "pending",
  };
  return {
    state: { ...state, cash: state.cash - totalCost, supplierOrders: [...state.supplierOrders, order] },
    order,
  };
}

export function getMenuCost(menu: MenuItem): number {
  return getRecipeCost(menu);
}

export function canPrepareMenu(state: BusinessState, menu: MenuItem): boolean {
  return menu.recipe.every((requirement) =>
    getStock(state, requirement.ingredientId) >= requirement.quantity,
  );
}

function getMenuDemandWeight(state: BusinessState, menu: MenuItem): number {
  const effectivePrice = Math.max(ECONOMY.minimumPrice, getEffectiveMenuPrice(state, menu));
  return menu.popularity * Math.pow(state.competitorPrice / effectivePrice, 1.15);
}

export function estimateCustomerDemand(state: BusinessState): number {
  const totalPopularity = state.menus.reduce((sum, menu) => sum + menu.popularity, 0);
  if (totalPopularity <= 0) return 0;
  const totalWeight = state.menus.reduce((sum, menu) => sum + getMenuDemandWeight(state, menu), 0);
  const district = getDistrict(state);
  const trafficFactor = district.footTraffic / district.competition;
  const weightedPriceFactor = (totalWeight / totalPopularity) * trafficFactor;
  const reputationFactor = 0.65 + state.reputation / 125;
  const interiorFactor = 1 + getInteriorUpgrade(state).demandBonus;
  const brandFactor = 1 + getStoreGrade(state).demandBonus;
  const module = getIndustryModule(state.businessType);
  return Math.max(
    0,
    Math.round(
      ECONOMY.baseCustomers *
        weightedPriceFactor *
        reputationFactor *
        state.economyIndex *
        interiorFactor *
        brandFactor *
        module.demandMultiplier *
        getMacroDemandMultiplier(state.macro),
    ),
  );
}

function getAverageCookMinutes(state: BusinessState): number {
  const totalWeight = state.menus.reduce((sum, menu) => sum + getMenuDemandWeight(state, menu), 0);
  if (totalWeight <= 0) return 0;
  const totalMinutes = state.menus.reduce(
    (sum, menu) => sum + getMenuDemandWeight(state, menu) * menu.cookMinutes,
    0,
  );
  return totalMinutes / totalWeight;
}

export function estimateWaitMinutes(
  state: BusinessState,
  demand: number = estimateCustomerDemand(state),
): number {
  if (demand <= 0) return 0;
  const averageCookMinutes = getAverageCookMinutes(state);
  const serviceCapacity = getServiceCapacity(state);
  const kitchenServings = averageCookMinutes > 0 ? Math.floor(getKitchenCapacity(state) / averageCookMinutes) : 0;
  const throughput = Math.min(serviceCapacity, kitchenServings, getSeatCapacity(state));
  if (throughput <= 0) return SERVICE_POLICY.maxWaitMinutes;
  const overload = demand / throughput - 1;
  return Math.min(
    SERVICE_POLICY.maxWaitMinutes,
    Math.round(Math.max(0, overload) * SERVICE_POLICY.waitMinutesPerOverload),
  );
}

export function calculateReviewRating(
  hygiene: number,
  serviceScore: number,
  waitMinutes: number,
  interiorBonus = 0,
  brandBonus = 0,
): number {
  const hygieneScore = clamp(hygiene, 0, 100);
  const service = clamp(serviceScore, 0, 100);
  const waitScore = clamp(100 - waitMinutes * SERVICE_POLICY.waitPenaltyPerMinute, 0, 100);
  const total =
    hygieneScore * SERVICE_POLICY.hygieneWeight +
    service * SERVICE_POLICY.serviceWeight +
    waitScore * SERVICE_POLICY.waitWeight;
  return Math.round(clamp(total / 20 + interiorBonus + brandBonus, 1, 5) * 10) / 10;
}

function createReviews(day: number, rating: number, businessType: BusinessTypeId = "restaurant"): CustomerReview[] {
  const module = getIndustryModule(businessType);
  const bucket = rating >= 4.2 ? module.reviewComments.positive : rating >= 3.2 ? module.reviewComments.neutral : module.reviewComments.negative;
  const fallbackPool = rating >= 4.2 ? POSITIVE_REVIEWS : rating >= 3.2 ? NEUTRAL_REVIEWS : NEGATIVE_REVIEWS;
  const pool = bucket.length > 0 ? bucket : fallbackPool;
  return [0, 1].map((offset) => ({
    author: REVIEW_AUTHORS[(day * 2 + offset) % REVIEW_AUTHORS.length] ?? "손님",
    rating,
    comment: pool[(day + offset) % pool.length] ?? "방문해 주셔서 감사합니다.",
  }));
}

function allocateDemand(state: BusinessState, totalDemand: number): Map<string, number> {
  const totalWeight = state.menus.reduce((sum, menu) => sum + getMenuDemandWeight(state, menu), 0);
  const allocations = new Map<string, number>();
  if (totalWeight <= 0) {
    state.menus.forEach((menu) => allocations.set(menu.id, 0));
    return allocations;
  }

  const fractions = state.menus.map((menu) => {
    const weight = getMenuDemandWeight(state, menu);
    const exact = (totalDemand * weight) / totalWeight;
    const base = Math.floor(exact);
    allocations.set(menu.id, base);
    return { id: menu.id, fraction: exact - base };
  });
  const remainder = totalDemand - [...allocations.values()].reduce((sum, value) => sum + value, 0);
  fractions.sort((a, b) => b.fraction - a.fraction);
  for (let i = 0; i < remainder; i += 1) {
    const item = fractions[i % fractions.length];
    allocations.set(item.id, (allocations.get(item.id) ?? 0) + 1);
  }
  return allocations;
}

function runSingleBusinessDay(state: BusinessState): BusinessState {
  const expiredBatches = state.ingredientBatches.filter(
    (batch) => batch.quantity > 0 && batch.expiresOn < state.day,
  );
  const expiredIngredients = summarizeBatches(expiredBatches);
  const expiredCost = expiredBatches.reduce(
    (total, batch) => total + batch.quantity * getIngredientDefinition(batch.ingredientId).unitCost,
    0,
  );
  const expiredQuantity = expiredBatches.reduce((sum, batch) => sum + batch.quantity, 0);
  const freshBatches = state.ingredientBatches
    .filter((batch) => batch.expiresOn >= state.day && batch.quantity > 0)
    .map((batch) => ({ ...batch }));
  const dueOrders = state.supplierOrders.filter(
    (order) => order.status === "pending" && order.arrivesOn <= state.day,
  );
  const deliveredOrders: DeliveryRecord[] = [];
  for (const order of dueOrders) {
    const definition = getIngredientDefinition(order.ingredientId);
    const supplier = SUPPLIERS.find((item) => item.id === order.supplierId);
    freshBatches.push({
      id: "delivery-" + order.id,
      ingredientId: order.ingredientId,
      quantity: order.quantity,
      purchasedOn: state.day,
      expiresOn: state.day + definition.shelfLifeDays - 1,
    });
    deliveredOrders.push({
      orderId: order.id,
      supplierName: supplier
        ? getModuleSupplierName(state.businessType, supplier.id)
        : "공급업체",
      ingredientId: order.ingredientId,
      quantity: order.quantity,
      delayDays: order.delayDays,
    });
  }
  const supplierOrders = state.supplierOrders.map((order) =>
    dueOrders.some((delivered) => delivered.id === order.id)
      ? { ...order, status: "delivered" as const }
      : order,
  );
  let workingState: BusinessState = {
    ...state,
    ingredients: summarizeBatches(freshBatches),
    ingredientBatches: freshBatches,
    supplierOrders,
  };
  const autoActive = isAutoManageActive(workingState);
  let autoCleaned = false;
  if (autoActive && workingState.hygiene < MANAGER_POLICY.autoCleanThreshold) {
    const cleaned = cleanStore(workingState);
    if (cleaned.cleaned) {
      workingState = cleaned.state;
      autoCleaned = true;
    }
  }
  const autoOrders: AutoOrderRecord[] = [];
  for (const rule of workingState.autoOrderRules) {
    if (!rule.enabled) continue;
    const stock = getStock(workingState, rule.ingredientId);
    const incoming = workingState.supplierOrders
      .filter((order) => order.ingredientId === rule.ingredientId && order.status === "pending")
      .reduce((sum, order) => sum + order.quantity, 0);
    if (stock + incoming > rule.reorderPoint) continue;
    const placed = placeSupplierOrder(workingState, rule.ingredientId, rule.orderQuantity);
    if (!placed.order) continue;
    workingState = placed.state;
    const supplier = SUPPLIERS.find((item) => item.id === placed.order!.supplierId);
    autoOrders.push({
      orderId: placed.order.id,
      supplierName: supplier
        ? getModuleSupplierName(workingState.businessType, supplier.id)
        : "공급업체",
      ingredientId: placed.order.ingredientId,
      quantity: placed.order.quantity,
      arrivesOn: placed.order.arrivesOn,
      delayDays: placed.order.delayDays,
    });
  }
  const customersWanted = estimateCustomerDemand(workingState);
  const waitMinutes = estimateWaitMinutes(workingState, customersWanted);
  const serviceScore = getServiceScore(workingState);
  const demandByMenu = allocateDemand(workingState, customersWanted);
  const menuSales: MenuSale[] = state.menus.map((menu) => ({
    menuId: menu.id,
    menuName: menu.name,
    wanted: demandByMenu.get(menu.id) ?? 0,
    sold: 0,
    revenue: 0,
    ingredientCost: 0,
    unitPrice: getEffectiveMenuPrice(workingState, menu),
    discountAmount: 0,
  }));
  const kitchenMinutesCapacity = getKitchenCapacity(workingState);
  let remainingCookMinutes = kitchenMinutesCapacity;
  let kitchenMinutesUsed = 0;
  let kitchenLimited = false;
  let remainingCapacity = Math.min(getServiceCapacity(workingState), getSeatCapacity(workingState));
  let revenue = 0;
  let ingredientCost = 0;
  let customersServed = 0;
  let discountAmount = 0;
  let adjustedSales = 0;
  const maxServingsFromStock = (menu: MenuItem): number =>
    menu.recipe.reduce((limit, requirement) => {
      const stock = getBatchStock(freshBatches, requirement.ingredientId);
      return Math.min(limit, Math.floor(stock / requirement.quantity));
    }, Number.MAX_SAFE_INTEGER);
  const recordSale = (menu: MenuItem, sale: MenuSale, quantity: number): void => {
    if (quantity <= 0) return;
    let menuCost = 0;
    for (const requirement of menu.recipe) {
      const used = quantity * requirement.quantity;
      consumeIngredient(freshBatches, requirement.ingredientId, used);
      menuCost += used * getIngredientDefinition(requirement.ingredientId).unitCost;
    }
    const saleRevenue = quantity * sale.unitPrice;
    const saleDiscount = Math.max(0, quantity * (menu.price - sale.unitPrice));
    sale.sold += quantity;
    sale.revenue += saleRevenue;
    sale.ingredientCost += menuCost;
    sale.discountAmount += saleDiscount;
    revenue += saleRevenue;
    ingredientCost += menuCost;
    discountAmount += saleDiscount;
    customersServed += quantity;
    remainingCapacity -= quantity;
    const cookTime = quantity * menu.cookMinutes;
    remainingCookMinutes -= cookTime;
    kitchenMinutesUsed += cookTime;
  };

  state.menus.forEach((menu, index) => {
    const sale = menuSales[index];
    const beforeKitchen = Math.max(0, Math.min(sale.wanted, remainingCapacity, maxServingsFromStock(menu)));
    const sold = Math.max(0, Math.min(beforeKitchen, Math.floor(remainingCookMinutes / menu.cookMinutes)));
    if (sold < beforeKitchen) kitchenLimited = true;
    recordSale(menu, sale, sold);
  });

  if ((state.emergencyMenuAdjust || autoActive) && remainingCapacity > 0) {
    let unmetDemand = menuSales.reduce((sum, sale) => sum + Math.max(0, sale.wanted - sale.sold), 0);
    state.menus.forEach((menu, index) => {
      if (remainingCapacity <= 0 || unmetDemand <= 0) return;
      const beforeKitchen = Math.min(unmetDemand, remainingCapacity, maxServingsFromStock(menu));
      const extra = Math.max(0, Math.min(beforeKitchen, Math.floor(remainingCookMinutes / menu.cookMinutes)));
      if (extra < beforeKitchen) kitchenLimited = true;
      if (extra <= 0) return;
      recordSale(menu, menuSales[index], extra);
      adjustedSales += extra;
      unmetDemand -= extra;
    });
  }

  const baseWages =
    state.employees.reduce((sum, employee) => sum + employee.dailyWage, 0) +
    (state.manager ? state.manager.dailyWage : 0);
  const wages = Math.round(baseWages * getLaborCostMultiplier(state.macro) * 100) / 100;
  const managerActions: string[] = [];
  if (autoCleaned) managerActions.push("매장 자동 청소");
  if (autoActive && discountAmount > 0) managerActions.push("임박 재료 할인");
  if (autoActive && adjustedSales > 0) managerActions.push("긴급 메뉴 조정");
  const rent = getDistrict(workingState).dailyRent;
  const utilities = Math.round(ECONOMY.dailyUtilities * getIndustryModule(workingState.businessType).utilitiesMultiplier);
  const franchiseResults: FranchiseResult[] = [];
  let royaltyIncome = 0;
  let franchise = state.franchise;
  if (franchise.established) {
    const logisticsSupport = getLogisticsLevel(workingState).level * FRANCHISE_POLICY.logisticsSupportPerLevel;
    const rateEffect =
      (FRANCHISE_POLICY.defaultRoyaltyRate - franchise.royaltyRate) * FRANCHISE_POLICY.royaltySensitivity;
    const nextFranchisees: FranchiseeState[] = [];
    for (const franchisee of franchise.franchisees) {
      const district = DISTRICTS.find((item) => item.id === franchisee.districtId);
      if (!district) continue;
      const dailyRevenue = getFranchiseDailyRevenue(workingState, franchisee.districtId);
      const royalty = Math.round(dailyRevenue * franchise.royaltyRate * 100) / 100;
      const satisfaction = clamp(
        Math.round(
          (franchisee.satisfaction +
            FRANCHISE_POLICY.dailySatisfactionBase +
            logisticsSupport +
            rateEffect) *
            10,
        ) / 10,
        0,
        100,
      );
      const left = satisfaction < FRANCHISE_POLICY.leaveThreshold;
      if (!left) {
        royaltyIncome += royalty;
        nextFranchisees.push({
          ...franchisee,
          satisfaction,
          lastRoyalty: royalty,
          totalRoyalties: Math.round((franchisee.totalRoyalties + royalty) * 100) / 100,
        });
      }
      franchiseResults.push({
        franchiseeId: franchisee.id,
        name: franchisee.name,
        districtId: franchisee.districtId,
        districtName: district.name,
        revenue: dailyRevenue,
        royalty: left ? 0 : royalty,
        satisfactionAfter: satisfaction,
        left,
      });
    }
    royaltyIncome = Math.round(royaltyIncome * 100) / 100;
    franchise = {
      ...franchise,
      franchisees: nextFranchisees,
      totalRoyalties: Math.round((franchise.totalRoyalties + royaltyIncome) * 100) / 100,
    };
  }
  const subsidiaryResults: SubsidiaryResult[] = [];
  let subsidiaryIncome = 0;
  const nextSubsidiaries = state.acquisition.subsidiaries.map((subsidiary) => {
    const target = ACQUISITION_TARGETS.find((item) => item.id === subsidiary.id);
    if (!target) return subsidiary;
    const forecast = getSubsidiaryForecast(workingState, target);
    subsidiaryIncome += forecast.profit;
    subsidiaryResults.push({
      id: target.id,
      name: target.name,
      businessType: target.businessType,
      revenue: forecast.revenue,
      profit: forecast.profit,
    });
    return {
      ...subsidiary,
      lastProfit: forecast.profit,
      totalProfit: Math.round((subsidiary.totalProfit + forecast.profit) * 100) / 100,
    };
  });
  subsidiaryIncome = Math.round(subsidiaryIncome * 100) / 100;
  const acquisition: AcquisitionState = {
    ...state.acquisition,
    subsidiaries: nextSubsidiaries,
    totalSubsidiaryProfit: Math.round((state.acquisition.totalSubsidiaryProfit + subsidiaryIncome) * 100) / 100,
  };
  const regionalResults: RegionalMarketResult[] = [];
  let regionalIncome = 0;
  const nextRegions = state.marketExpansion.regions.map((entry) => {
    if (!entry.entered) return entry;
    const region = MARKET_REGIONS.find((item) => item.id === entry.regionId);
    if (!region) return entry;
    const forecast = getRegionMarketForecast(workingState, region);
    regionalIncome += forecast.profit;
    regionalResults.push({
      regionId: region.id,
      name: region.name,
      country: region.country,
      revenue: forecast.revenue,
      tariff: forecast.tariff,
      profit: forecast.profit,
    });
    return {
      ...entry,
      lastRevenue: forecast.revenue,
      lastProfit: forecast.profit,
      totalRevenue: Math.round((entry.totalRevenue + forecast.revenue) * 100) / 100,
      totalProfit: Math.round((entry.totalProfit + forecast.profit) * 100) / 100,
    };
  });
  regionalIncome = Math.round(regionalIncome * 100) / 100;
  const marketExpansion: MarketExpansionState = {
    ...state.marketExpansion,
    regions: nextRegions,
    totalRegionalProfit: Math.round((state.marketExpansion.totalRegionalProfit + regionalIncome) * 100) / 100,
  };
  // 식재료 구매 시 현금은 이미 차감된다. 따라서 손익에는 사용·폐기 원가를 반영하되,
  // 현금 흐름에서는 같은 재료비를 다시 차감하지 않는다.
  const operatingProfit =
    revenue -
    ingredientCost -
    expiredCost -
    wages -
    rent -
    utilities +
    royaltyIncome +
    subsidiaryIncome +
    regionalIncome;
  const interestExpense = state.finance.loan
    ? Math.round(state.finance.loan.principal * getDailyInterestRateForMacro(state.macro) * 100) / 100
    : 0;
  const taxableProfit = operatingProfit - interestExpense;
  const tax = Math.max(0, taxableProfit * ECONOMY.taxRate);
  const netProfit = operatingProfit - interestExpense - tax;
  const operatingCashFlow =
    revenue -
    wages -
    rent -
    utilities -
    tax +
    royaltyIncome -
    interestExpense +
    subsidiaryIncome +
    regionalIncome;
  let finance: FinanceState = {
    ...state.finance,
    totalTaxPaid: Math.round((state.finance.totalTaxPaid + tax) * 100) / 100,
    totalInterestPaid: Math.round((state.finance.totalInterestPaid + interestExpense) * 100) / 100,
  };
  if (finance.loan) {
    finance = {
      ...finance,
      loan: {
        ...finance.loan,
        dailyInterestRate: getDailyInterestRateForMacro(calculateMacroEconomy(state.day + 1)),
      },
    };
  }
  let cashAfter = workingState.cash + operatingCashFlow;
  let loanRepayment = 0;
  if (finance.loan && finance.loan.principal > 0 && finance.autoRepay) {
    const available = Math.max(0, cashAfter - FINANCE_POLICY.autoRepayReserve);
    const repayment = Math.min(finance.loan.principal, Math.round(available * 100) / 100);
    if (repayment > 0) {
      loanRepayment = repayment;
      cashAfter = Math.round((cashAfter - repayment) * 100) / 100;
      const remaining = Math.round((finance.loan.principal - repayment) * 100) / 100;
      finance = {
        ...finance,
        loan: remaining > 0.005 ? { ...finance.loan, principal: remaining } : null,
        totalRepaid: Math.round((finance.totalRepaid + repayment) * 100) / 100,
      };
    }
  }
  const netCashFlow = operatingCashFlow - loanRepayment;
  const cashShortageDays = cashAfter < 0 ? state.cashShortageDays + 1 : 0;
  const closedOn =
    cashAfter < 0 && cashShortageDays >= BANKRUPTCY_POLICY.maxNegativeCashDays ? state.day : null;
  const serviceRatio = customersWanted === 0 ? 1 : customersServed / customersWanted;
  const hygiene = clamp(
    Math.round(
      (workingState.hygiene - HYGIENE_POLICY.dailyDecay - (expiredQuantity > 0 ? HYGIENE_POLICY.wastePenalty : 0)) * 10,
    ) / 10,
    0,
    100,
  );
  const reviewRating = calculateReviewRating(
    hygiene,
    serviceScore,
    waitMinutes,
    getInteriorUpgrade(workingState).reviewBonus,
    getStoreGrade(workingState).reviewBonus,
  );
  const reviews = createReviews(state.day, reviewRating, workingState.businessType);

  let reputationAfter = state.reputation;
  if (serviceRatio >= 0.95) reputationAfter += 0.8;
  else if (serviceRatio < 0.8) reputationAfter -= 1.8;
  reputationAfter += (reviewRating - 3.5) * 0.8;
  if (hygiene < HYGIENE_POLICY.lowThreshold) reputationAfter -= 0.8;
  reputationAfter = clamp(Math.round(reputationAfter * 10) / 10, 0, 100);
  const storeGrade = withModuleGrade(workingState.businessType, findStoreGrade(reputationAfter)).name;
  const brandReviewCount = state.brandReviewCount + reviews.length;
  const brandRatingTotal =
    state.brandRatingTotal + reviews.reduce((sum, review) => sum + review.rating, 0);
  const brandAverageRating = Math.round((brandRatingTotal / brandReviewCount) * 10) / 10;

  const day = state.day + 1;
  const competitorPrice = calculateModuleCompetitorPrice(day, getDistrict(workingState), workingState.businessType);
  const economyIndex = clamp(1 + Math.sin(day * 0.31) * 0.06, 0.9, 1.1);
  const macro = calculateMacroEconomy(day);
  const reliabilityBySupplier = new Map<SupplierId, number>(
    state.suppliers.map((item) => [item.supplierId, item.reliability]),
  );
  for (const order of dueOrders) {
    const supplier = SUPPLIERS.find((item) => item.id === order.supplierId);
    if (!supplier) continue;
    const current = reliabilityBySupplier.get(supplier.id) ?? supplier.reliability;
    const change = order.delayDays > 0 ? -(3 + order.delayDays * 2) : 0.5;
    reliabilityBySupplier.set(supplier.id, clamp(Math.round((current + change) * 10) / 10, 40, 99));
  }
  const suppliers: SupplierState[] = SUPPLIERS.map((supplier, index) => {
    const priceMultiplier = calculateSupplierPriceMultiplier(index, day, macro);
    return {
      supplierId: supplier.id,
      unitPrice: Math.round(supplier.unitPrice * priceMultiplier * 100) / 100,
      priceMultiplier,
      reliability: reliabilityBySupplier.get(supplier.id) ?? supplier.reliability,
    };
  });
  const employees: Employee[] = state.employees.map((employee) => {
    const fairWage = getFairWage(employee);
    const wageGap = (employee.dailyWage - fairWage) / fairWage;
    const satisfactionChange = clamp(
      wageGap * STAFF_POLICY.wageSensitivity,
      -STAFF_POLICY.maxSatisfactionChangePerDay,
      STAFF_POLICY.maxSatisfactionChangePerDay,
    );
    const satisfaction = clamp(Math.round((employee.satisfaction + satisfactionChange) * 10) / 10, 0, 100);
    const skillGain =
      satisfaction >= STAFF_POLICY.lowSatisfactionThreshold
        ? STAFF_POLICY.dailySkillGain
        : STAFF_POLICY.lowSatisfactionSkillGain;
    const skill = clamp(Math.round((employee.skill + skillGain) * 10) / 10, 0, 100);
    return { ...employee, skill, satisfaction };
  });
  const ingredientBatches = freshBatches.filter((batch) => batch.quantity > 0);
  const ingredients = summarizeBatches(ingredientBatches);
  const report: DailyReport = {
    day: state.day,
    customersWanted,
    customersServed,
    revenue,
    ingredientCost,
    wages,
    managerActions,
    rent,
    utilities,
    tax,
    interestExpense,
    operatingCashFlow,
    loanRepayment,
    netCashFlow,
    netProfit,
    cashAfter,
    reputationAfter,
    storeGrade,
    brandReviewCount,
    brandAverageRating,
    hygieneAfter: hygiene,
    serviceScore,
    waitMinutes,
    reviewRating,
    reviews,
    ingredientStocksAfter: ingredients.map((item) => ({ ...item })),
    expiredIngredients: expiredIngredients.filter((item) => item.quantity > 0),
    expiredCost,
    discountAmount,
    adjustedSales,
    kitchenMinutesUsed,
    kitchenMinutesCapacity,
    kitchenLimited,
    deliveredOrders,
    autoOrders,
    menuSales,
    branchResults: [],
    royaltyIncome,
    franchiseResults,
    subsidiaryIncome,
    subsidiaryResults,
    regionalIncome,
    regionalResults,
  };

  return {
    ...state,
    day,
    cash: cashAfter,
    cashShortageDays,
    closedOn,
    totalRevenue: state.totalRevenue + revenue,
    totalNetProfit: state.totalNetProfit + netProfit,
    reputation: reputationAfter,
    brandReviewCount,
    brandRatingTotal,
    hygiene,
    ingredients,
    ingredientBatches,
    supplierOrders: workingState.supplierOrders,
    suppliers,
    competitorPrice,
    economyIndex,
    employees,
    franchise,
    finance,
    acquisition,
    macro,
    marketExpansion,
    history: [report, ...state.history].slice(0, 14),
  };
}

export function runBusinessDay(state: BusinessState): BusinessState {
  if (state.closedOn !== null) return state;
  const mainYesterday = captureStoreSettings(state);
  if (!state.secondBranch) {
    return { ...runSingleBusinessDay(state), yesterdaySettings: mainYesterday };
  }
  const branchYesterday = captureStoreSettings(state.secondBranch);
  const mainNext = runSingleBusinessDay({ ...state, secondBranch: null });
  const branchInput: BusinessState = {
    ...state.secondBranch,
    cash: mainNext.cash,
    headquarters: { ...state.headquarters },
    macro: { ...state.macro },
    secondBranch: null,
  };
  const branchNext = runSingleBusinessDay(branchInput);
  const mainReport = mainNext.history[0];
  const branchReport = branchNext.history[0];
  const finalCash = branchNext.cash;
  const cashShortageDays = finalCash < 0 ? state.cashShortageDays + 1 : 0;
  const closedOn =
    finalCash < 0 && cashShortageDays >= BANKRUPTCY_POLICY.maxNegativeCashDays ? state.day : null;
  const storedBranch: BusinessState = {
    ...branchNext,
    cash: 0,
    cashShortageDays: 0,
    closedOn: null,
    yesterdaySettings: branchYesterday,
  };
  if (!mainReport || !branchReport) {
    return {
      ...mainNext,
      cash: finalCash,
      cashShortageDays,
      closedOn,
      yesterdaySettings: mainYesterday,
      secondBranch: storedBranch,
    };
  }
  const branchResult: BranchResult = {
    branchId: "second-branch",
    branchName: branchNext.businessName,
    districtId: branchNext.districtId,
    districtName: getDistrict(branchNext).name,
    customersServed: branchReport.customersServed,
    revenue: branchReport.revenue,
    ingredientCost: branchReport.ingredientCost,
    wages: branchReport.wages,
    rent: branchReport.rent,
    utilities: branchReport.utilities,
    tax: branchReport.tax,
    netProfit: branchReport.netProfit,
  };
  const combinedReport: DailyReport = {
    ...mainReport,
    cashAfter: branchNext.cash,
    branchResults: [branchResult],
  };
  return {
    ...mainNext,
    cash: finalCash,
    cashShortageDays,
    closedOn,
    yesterdaySettings: mainYesterday,
    secondBranch: storedBranch,
    history: [combinedReport, ...mainNext.history.slice(1)],
  };
}
