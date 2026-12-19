import "./style.css";
import {
  ACQUISITION_TARGETS,
  acquireCompany,
  BANKRUPTCY_POLICY,
  AUTO_ORDER_PRESETS,
  BUSINESS_TYPES,
  applyAutoOrderPreset,
  buyIngredient,
  calculateCookMinutes,
  canPrepareMenu,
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
  getActiveAutoOrderPreset,
  getBrandAverageRating,
  getBusinessType,
  getCreditLimit,
  getDailyChecklist,
  getDistrict,
  getExpansionAccess,
  getFinancialHealth,
  getFranchiseDailyRevenue,
  getEffectiveMenuPrice,
  getGoalProgress,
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
  getRecommendedOrders,
  getRecoveryAdvice,
  getRegionMarketForecast,
  getSeatCapacity,
  getSeatUpgrade,
  getServiceScore,
  getSubsidiaryForecast,
  getStaffRole,
  getStaffRoleName,
  getStaffSummary,
  getStoreGrade,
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
  MANAGER_POLICY,
  MARKET_REGIONS,
  MENU_DEVELOPMENT,
  moveDistrict,
  openSecondBranch,
  placeRecommendedOrders,
  placeSupplierOrder,
  recruitFranchisee,
  removeMenu,
  repayLoan,
  restoreYesterdaySettings,
  runBusinessDay,
  SEAT_UPGRADES,
  SECOND_STORE_POLICY,
  setAutoManage,
  setAutoOrderRule,
  setAutoRepay,
  setRoyaltyRate,
  setEmployeeWage,
  setExpiryResponse,
  setMenuPrice,
  STAFF_POLICY,
  startBusiness,
  STARTING_DISTRICT_ID,
  STORE_GRADES,
  SUPPLIERS,
  takeLoan,
  terminateFranchisee,
  trainEmployee,
  upgradeInterior,
  upgradeKitchen,
  upgradeLogistics,
  upgradeSeats,
  type AutoOrderPresetId,
  type BusinessState,
  type BusinessTypeId,
  type DailyReport,
  type DistrictId,
  type ExpansionFeatureId,
  type FinancialHealth,
  type GoalProgress,
  type IngredientId,
  type RecipeRequirement,
  type RecoveryTip,
  type RegionId,
} from "./simulation";
import {
  getFranchiseTerminationConfirmation,
  getManagerDismissalConfirmation,
  getMenuRemovalConfirmation,
  getNewGameConfirmation,
  getStaffDismissalConfirmation,
  type ConfirmationCopy,
} from "./feedback";
import { clearSave, loadSave, writeSave, type SaveLoadResult } from "./save";
import { buildStoreSceneModel, createStoreScene, type StoreSceneController } from "./storeScene";
import { SCREEN_TABS, getScreenForTargetId, resolveInitialScreen, type ScreenId } from "./uiScreens";
import { getModalTabTarget } from "./modalAccessibility";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("앱 컨테이너를 찾을 수 없습니다.");

let state: BusinessState = createInitialState();
let selectedBusinessType: BusinessTypeId = "restaurant";
let gameStarted = false;
let storeScene: StoreSceneController | undefined;
const expiryDiscountPercent = Math.round(EXPIRY_POLICY.discountRate * 100);
const expandablePanelIds: readonly ExpansionFeatureId[] = ["branch", "hq", "franchise", "acquisition", "region"];
const expandedPanels = new Set<ExpansionFeatureId>();
const openReportDays = new Set<number>();
type StoreTab = "main" | "branch";
let activeStore: StoreTab = "main";
const EMPTY_REPORT_TEXT = "아직 영업 기록이 없어요. 첫 영업을 시작해 보세요.";

function getViewedState(): BusinessState {
  if (activeStore === "branch" && state.secondBranch) {
    return {
      ...state.secondBranch,
      headquarters: state.headquarters,
      macro: state.macro,
    };
  }
  return state;
}

function getOperatedStore(): BusinessState {
  if (activeStore === "branch" && state.secondBranch) {
    return {
      ...state.secondBranch,
      cash: state.cash,
      cashShortageDays: 0,
      closedOn: null,
      headquarters: { ...state.headquarters },
      macro: { ...state.macro },
      secondBranch: null,
    };
  }
  return state;
}

function commitStoreState(targetsBranch: boolean, next: BusinessState): void {
  if (targetsBranch) {
    state = {
      ...state,
      cash: next.cash,
      secondBranch: {
        ...next,
        cash: 0,
        cashShortageDays: 0,
        closedOn: null,
        secondBranch: null,
      },
    };
    return;
  }
  state = next;
}

function updateActiveStore(transform: (store: BusinessState) => BusinessState): void {
  const targetsBranch = activeStore === "branch" && state.secondBranch !== null;
  commitStoreState(targetsBranch, transform(getOperatedStore()));
}

function mutateActiveStore<T extends { state: BusinessState }>(action: (store: BusinessState) => T): T {
  const targetsBranch = activeStore === "branch" && state.secondBranch !== null;
  const result = action(getOperatedStore());
  commitStoreState(targetsBranch, result.state);
  return result;
}

const eyebrow = (text: string): string => `<p class="eyebrow">${text}</p>`;

app.innerHTML = `
  <div id="startupScreen" class="startup-screen" role="dialog" aria-modal="true" aria-label="업종 선택 창업">
    <div class="startup-card">
      <div class="startup-intro">
        ${eyebrow("새 가게 열기")}
        <h2>어떤 업종으로 창업할까?</h2>
        <p class="muted">업종마다 시작 자금과 상권, 품목이 달라요. 원하는 업종을 고르세요.</p>
        <span class="seal startup-seal" aria-hidden="true">창업</span>
      </div>
      <div id="startupTypes" class="startup-types"></div>
      <div id="startupDetail" class="startup-detail"></div>
      <div class="startup-actions">
        <small id="startupNotice" class="hint"></small>
        <button id="startBusiness" class="primary-button">창업 시작</button>
      </div>
    </div>
  </div>
  <div id="closureScreen" class="startup-screen closure-screen hidden" role="dialog" aria-modal="true" aria-label="폐업 안내">
    <div class="startup-card closure-card">
      <div class="startup-intro">
        ${eyebrow("영업 종료")}
        <h2>사업을 접었어요</h2>
        <p id="closureReason" class="muted"></p>
        <span class="seal seal-closed" aria-hidden="true">폐업</span>
      </div>
      <div id="closureSummary" class="hq-summary closure-summary"></div>
      <div>
        <h3 class="closure-subtitle">다음에는 이렇게 회복해 보세요</h3>
        <div id="closureRecoveryList" class="recovery-list"></div>
      </div>
      <div class="startup-actions">
        <small class="hint">새 게임을 시작하면 저장된 기록이 지워져요.</small>
        <button id="restartAfterClosure" class="primary-button" type="button">새 게임 시작</button>
      </div>
    </div>
  </div>
  <div class="top-shell">
  <header class="topbar">
    <a class="brand" href="#" aria-label="장사왕 홈">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M2.5 7.5l5 3.5L12 4l4.5 7 5-3.5-2 11h-15l-2-11z" fill="currentColor"/></svg>
      </span>
      <span class="brand-name">장사왕</span>
      <span class="brand-sub">사업 경영 시뮬레이션</span>
    </a>
    <div class="top-metrics">
      <div><small>보유 현금</small><strong id="cashValue">-</strong></div>
      <div><small>브랜드 평판</small><strong id="reputationValue">-</strong></div>
      <div><small>영업일</small><strong id="dayValue">-</strong></div>
    </div>
    <div class="save-controls">
      <span id="saveStatus" class="save-status" role="status">자동 저장</span>
      <button id="newGame" type="button" class="new-game-button">새 게임</button>
    </div>
  </header>
  </div>
  <nav class="section-nav" aria-label="화면 전환">
    ${SCREEN_TABS.map(
      (tab) =>
        `<a class="section-tab${tab.id === "today" ? " active" : ""}" href="#${tab.panelId}" data-screen-tab="${tab.id}" aria-controls="${tab.panelId}"${tab.id === "today" ? ' aria-current="page"' : ""}>${tab.label}</a>`,
    ).join("\n    ")}
  </nav>
  <main class="layout">
    <div class="screen screen-today" id="todayScreen" data-screen="today">
      <div class="intro-row">
        <div>${eyebrow("나의 첫 가게")}<h1 id="introTitle">작은 식당에서 시작하기</h1><p class="muted" id="introDescription">메뉴와 재료를 관리하며 단골을 만들어 봐.</p></div>
        <span class="status-pill" id="businessStatus">영업 준비</span>
      </div>
      <section class="panel todo-panel" id="todoSection">
        <div class="section-heading"><div>${eyebrow("오늘의 준비")}<h2>오늘 할 일</h2></div><span class="grade-badge" id="todoBadge">-</span></div>
        <div id="firstGoalGuide" class="first-goal-guide" hidden></div>
        <div id="todoChecklist" class="todo-list"></div>
      </section>
      <section class="panel risk-panel" id="riskSection">
        <div class="section-heading"><div>${eyebrow("현금 점검")}<h2>자금 위험과 회복 안내</h2></div><span class="grade-badge risk-badge" id="riskBadge">-</span></div>
        <div id="riskPanelBody"></div>
      </section>
    </div>
    <div class="screen screen-store" id="storeScreen" data-screen="store" hidden>
      <section class="scene-card" id="sceneSection">
        <div class="scene-heading"><div>${eyebrow("매장 풍경")}<h2 id="sceneTitle">우리 식당</h2></div><span class="scene-caption" id="businessTypeCaption">나의 첫 번째 매장</span></div>
        <div class="scene-stage">
          <div id="storeScene" class="store-scene" role="group" aria-label="매장 내부 3D 장면"></div>
          <div class="scene-overlay" aria-hidden="true"><span id="sceneStatusBadge" class="scene-status">영업 준비</span><span id="sceneStoreBadge" class="scene-store-badge">본점</span></div>
        </div>
        <div class="scene-foot"><span id="sceneSummary">직원 2명 · 시설 1단계</span><span>영업일 제 <b id="sceneDay">1</b>일</span></div>
      </section>
      <section class="panel brand-panel" id="brandSection">
        <div class="section-heading"><div>${eyebrow("가게 이름값")}<h2>매장 등급과 브랜드 평판</h2></div><span class="grade-badge" id="storeGradeBadge">-</span></div>
        <div class="brand-summary">
          <div><small>브랜드 평판</small><strong id="brandReputation">-</strong></div>
          <div><small>누적 리뷰</small><strong id="brandReviewCount">-</strong></div>
          <div><small>브랜드 평균 평점</small><strong id="brandAverageRating">-</strong></div>
        </div>
        <div class="grade-progress"><span id="gradeProgressBar"></span></div>
        <p id="gradeNextText" class="hint">-</p>
        <div id="gradeList" class="grade-list"></div>
      </section>
    </div>
    <div class="screen screen-goal" id="goalScreen" data-screen="goal" hidden>
      <section class="panel goal-panel" id="goalSection">
        <div class="section-heading"><div>${eyebrow("목표 수첩")}<h2>단계별 목표</h2></div><span class="grade-badge" id="goalBadge">-</span></div>
        <div id="goalPanelBody"></div>
      </section>
    </div>
    <div class="screen screen-expand" id="expandScreen" data-screen="expand" hidden>
      <section class="panel branch-panel expandable-panel" id="branchSection">
        <div class="section-heading"><div>${eyebrow("두 번째 가게")}<h2>두 번째 매장과 지점별 손익</h2></div><div class="heading-tools"><span class="grade-badge" id="branchBadge">-</span><button type="button" class="panel-toggle" data-toggle-panel="branch" aria-expanded="false" aria-controls="branchPanel" hidden>펼치기</button></div></div>
        <p class="panel-lock-note" id="branchLockNote" hidden></p>
        <div id="branchPanel" class="panel-body"></div>
      </section>
      <section class="hq-panel panel expandable-panel" id="hqSection">
        <div class="section-heading"><div>${eyebrow("본사")}<h2>본사·물류·공동 구매</h2></div><div class="heading-tools"><span class="grade-badge" id="hqBadge">-</span><button type="button" class="panel-toggle" data-toggle-panel="hq" aria-expanded="false" aria-controls="hqPanel" hidden>펼치기</button></div></div>
        <p class="panel-lock-note" id="hqLockNote" hidden></p>
        <div id="hqPanel" class="panel-body"></div>
      </section>
      <section class="franchise-panel panel expandable-panel" id="franchiseSection">
        <div class="section-heading"><div>${eyebrow("가맹 사업")}<h2>프랜차이즈와 가맹점 관리</h2></div><div class="heading-tools"><span class="grade-badge" id="franchiseBadge">-</span><button type="button" class="panel-toggle" data-toggle-panel="franchise" aria-expanded="false" aria-controls="franchisePanel" hidden>펼치기</button></div></div>
        <p class="panel-lock-note" id="franchiseLockNote" hidden></p>
        <div id="franchisePanel" class="panel-body"></div>
      </section>
      <section class="acquisition-panel panel expandable-panel" id="acquisitionSection">
        <div class="section-heading"><div>${eyebrow("기업 인수")}<h2>기업 인수와 자회사</h2></div><div class="heading-tools"><span class="grade-badge" id="acquisitionBadge">-</span><button type="button" class="panel-toggle" data-toggle-panel="acquisition" aria-expanded="false" aria-controls="acquisitionPanel" hidden>펼치기</button></div></div>
        <p class="panel-lock-note" id="acquisitionLockNote" hidden></p>
        <div id="acquisitionPanel" class="panel-body"></div>
      </section>
      <section class="region-panel panel expandable-panel" id="regionSection">
        <div class="section-heading"><div>${eyebrow("더 넓은 시장")}<h2>지역·국가 시장과 거시경제</h2></div><div class="heading-tools"><span class="grade-badge" id="regionBadge">-</span><button type="button" class="panel-toggle" data-toggle-panel="region" aria-expanded="false" aria-controls="regionPanel" hidden>펼치기</button></div></div>
        <p class="panel-lock-note" id="regionLockNote" hidden></p>
        <div id="regionPanel" class="panel-body"></div>
      </section>
    </div>
    <div class="screen screen-finance" id="financeScreen" data-screen="finance" hidden>
      <section class="finance-panel panel" id="financeSection">
        <div class="section-heading"><div>${eyebrow("장부")}<h2>대출·이자·세금·현금 흐름</h2></div><span class="grade-badge" id="financeBadge">-</span></div>
        <div id="financePanel"></div>
      </section>
    </div>
    <div class="screen screen-report" id="reportScreen" data-screen="report" hidden>
      <section class="report-card" id="reportSection">
        <div class="section-heading"><div>${eyebrow("영업 일지")}<h2>최근 경영 기록</h2></div><span class="muted">최근 7일</span></div>
        <div id="reportList" class="report-list"><p class="empty-state">${EMPTY_REPORT_TEXT}</p></div>
      </section>
    </div>
    <div class="screen screen-ops" id="opsScreen" data-screen="ops" hidden>
      <section class="panel" id="opsSection">
        <div id="storeTabs" class="store-tabs" role="tablist" aria-label="운영 매장 선택"></div>
        <div class="quick-settings" id="quickSettings">
          <div class="quick-copy"><strong>어제 설정 다시 쓰기</strong><small id="yesterdaySettingsHint">하루 영업을 마치면 그날 설정이 저장돼요.</small></div>
          <button id="repeatYesterday" type="button" class="buy-button" disabled>어제 설정 그대로</button>
        </div>
        <div class="section-heading"><div>${eyebrow("매일 운영")}<h2 id="menuHeading">메뉴 관리</h2></div><span class="live-dot" id="menuCount">3개 메뉴</span></div>
        <div id="menuList" class="menu-list"></div>
        <div class="develop-block">
          <div class="control-label"><span id="developLabel">새 메뉴 개발</span><strong>개발비 ${money(MENU_DEVELOPMENT.cost)}</strong></div>
          <div class="develop-grid">
            <input id="newMenuName" type="text" maxlength="${MENU_DEVELOPMENT.nameMaxLength}" placeholder="새 메뉴 이름" aria-label="새 메뉴 이름">
            <input id="newMenuPrice" type="number" min="${ECONOMY.minimumPrice * 1_000}" max="${ECONOMY.maximumPrice * 1_000}" step="500" value="12000" aria-label="새 메뉴 판매가(원)">
          </div>
          <div id="newMenuRecipe" class="recipe-grid">
            ${INGREDIENTS.map((definition) => `<label class="recipe-pick"><span>${definition.name}</span><input type="number" min="0" max="${MENU_DEVELOPMENT.maxRecipeQuantity}" step="1" value="0" data-recipe-ingredient="${definition.id}" aria-label="${definition.name} 수량"></label>`).join("")}
          </div>
          <div class="develop-foot"><small id="newMenuCost" class="hint">예상 원가 0원</small><button id="developMenu" class="buy-button">메뉴 개발</button></div>
          <p id="menuNotice" class="hint notice" role="status" aria-live="polite"></p>
        </div>
        <div class="expiry-block">
          <div class="control-label"><span>임박 재료 대응</span><strong>오늘·내일 만료 대상</strong></div>
          <label class="toggle-row"><input type="checkbox" id="discountExpiring"><span><b>임박 재료 할인</b><small>오늘·내일 만료 재료를 쓰는 메뉴를 ${expiryDiscountPercent}% 할인해요.</small></span></label>
          <label class="toggle-row"><input type="checkbox" id="emergencyMenuAdjust"><span><b>긴급 메뉴 조정</b><small>재료가 부족한 메뉴의 손님을 팔 수 있는 메뉴로 돌려요.</small></span></label>
        </div>
        <div class="section-heading ingredient-heading"><div>${eyebrow("재고")}<h2 id="ingredientHeading">식재료 관리</h2></div></div>
        <div id="orderAssistant" class="assistant-block">
          <div class="control-label"><span>추천 발주</span><strong id="recommendedOrderCost">-</strong></div>
          <p id="recommendedOrderText" class="hint"></p>
          <button id="orderRecommended" type="button" class="buy-button" disabled>추천 발주 한 번에</button>
        </div>
        <div class="assistant-block">
          <div class="control-label"><span>자동 발주 기준</span><strong>한 번에 적용</strong></div>
          <div id="autoPresetButtons" class="preset-buttons" role="group" aria-label="자동 발주 기준"></div>
          <p id="autoPresetHint" class="hint"></p>
        </div>
        <div id="ingredientList" class="ingredient-list"></div>
        <p class="hint">영업 전 재고가 발주점 이하이면 자동으로 미리 주문해요.</p>
        <div class="section-heading supplier-heading"><div>${eyebrow("거래처")}<h2>공급업체 주문</h2></div></div>
        <div id="supplierList" class="supplier-list"></div>
        <p class="hint supplier-hint">물가가 오르면 단가가 오르고, 신뢰도가 낮으면 납품이 늦어요.</p>
        <div id="supplierOrderList" class="supplier-order-list"></div>
        <div class="control-block">
          <div class="control-label"><span>매장 위생</span><strong id="hygieneControlValue">-</strong></div>
          <div class="kitchen-row"><span>하루 ${HYGIENE_POLICY.dailyDecay}씩 떨어지고, 폐기 시 ${HYGIENE_POLICY.wastePenalty} 더 떨어져</span><button id="cleanStore" class="buy-button has-reason-text" aria-describedby="cleanStoreReason">매장 청소 · ${money(HYGIENE_POLICY.cleaningCost)}</button><small id="cleanStoreReason" class="disabled-reason" aria-live="polite"></small></div>
          <p class="hint">위생이 낮으면 평점·평판이 내려가고, 청소하면 ${HYGIENE_POLICY.cleaningGain} 올라요.</p>
        </div>
        <div class="control-block">
          <div class="control-label"><span>직원 관리</span><strong id="staffValue">-</strong></div>
          <div id="staffList" class="staff-list"></div>
          <p id="staffSummary" class="hint">-</p>
          <div class="hire-row">
            <button id="hireService" class="buy-button">홀 직원 채용 · ${money(getStaffRole("service").hiringCost)}</button>
            <button id="hireKitchen" class="buy-button">주방 직원 채용 · ${money(getStaffRole("kitchen").hiringCost)}</button>
          </div>
          <p id="staffHint" class="hint"></p>
        </div>
        <div class="control-block">
          <div class="control-label"><span>매니저</span><strong id="managerValue">-</strong></div>
          <div id="managerPanel" class="manager-panel"></div>
          <p class="hint">고용하면 하루 급여 ${money(MANAGER_POLICY.dailyWage)}, 자동 운영을 켜면 청소·할인·조정을 대신해요.</p>
        </div>
        <div class="control-block">
          <div class="control-label"><span>시설 개선</span><strong id="facilityValue">-</strong></div>
          <div id="facilityList" class="facility-list"></div>
          <p id="facilityHint" class="hint"></p>
        </div>
        <button id="openBusiness" class="primary-button">하루 영업 시작</button>
        <p class="hint bottom-hint">가격이 비싸면 손님이 줄고, 재료가 부족한 메뉴는 팔 수 없어요.</p>
        <details class="rules-more">
          <summary>운영 규칙 자세히 보기</summary>
          <ul>
            <li>자동 발주는 영업 전 재고와 예정 물량을 확인하고 미리 결제해요.</li>
            <li>공급 단가는 매일 바뀌고, 신뢰도가 낮으면 납품이 1~2일 늦어질 수 있어요.</li>
            <li>위생은 하루 ${HYGIENE_POLICY.dailyDecay}씩, 폐기 때마다 ${HYGIENE_POLICY.wastePenalty}씩 내려가요.</li>
            <li>새 직원 숙련도는 ${STAFF_POLICY.newHireSkill}에서 시작하고, 실업률이 낮으면 인건비가 조금 올라요.</li>
            <li>매니저 자동 운영은 위생이 ${MANAGER_POLICY.autoCleanThreshold} 미만이면 청소·임박 할인·긴급 조정을 처리해요.</li>
          </ul>
        </details>
      </section>
      <section class="panel market-panel" id="marketSection">
        <div class="section-heading"><div>${eyebrow("동네 시장")}<h2>주변 상권</h2></div></div>
        <div class="market-row"><span id="competitorLabel">경쟁 식당 평균 가격</span><strong id="competitorValue">-</strong></div>
        <div class="market-row"><span>지역 경기 지수</span><strong id="economyValue">-</strong></div>
        <div class="market-row"><span id="demandLabel">오늘 예상 손님</span><strong id="demandValue">-</strong></div>
        <div class="market-row"><span>매장 위생</span><strong id="hygieneValue">-</strong></div>
        <div class="market-row"><span>서비스 점수</span><strong id="serviceValue">-</strong></div>
        <div class="market-row"><span>예상 대기 시간</span><strong id="waitValue">-</strong></div>
        <p class="hint">경기·경쟁 가격은 매일 바뀌고, 위생·서비스·대기가 평점에 반영돼요.</p>
        <div class="section-heading district-heading"><div>${eyebrow("상권")}<h2>상권 선택</h2></div><span class="live-dot" id="districtName">-</span></div>
        <p id="districtDescription" class="hint district-desc">-</p>
        <div class="district-stats">
          <div><small>유동 인구</small><strong id="districtTraffic">-</strong></div>
          <div><small>소비력</small><strong id="districtSpending">-</strong></div>
          <div><small>경쟁 강도</small><strong id="districtCompetition">-</strong></div>
          <div><small>임대료</small><strong id="districtRent">-</strong></div>
        </div>
        <div id="districtList" class="district-list"></div>
        <p class="hint">상권을 옮기면 이전 비용 ${money(DISTRICT_POLICY.movingCost)}이 들어요.</p>
      </section>
    </div>
  </main>
  <div class="action-bar" id="actionBar" role="region" aria-label="영업 바로가기">
    <div class="action-summary">
      <span class="action-day">제 <b id="actionDay">1</b>일</span>
      <strong id="actionCash" class="action-cash">-</strong>
      <span id="actionStatus" class="status-pill action-status">영업 준비</span>
    </div>
    <button id="runDayAction" type="button" class="action-run">하루 영업 시작</button>
    <p id="actionNotice" class="action-notice" role="status" aria-live="polite"></p>
  </div>
  <footer class="footer">장사왕 · 사업 경영 시뮬레이션 · v0.1.3</footer>
  <dialog id="confirmDialog" class="confirm-dialog" aria-labelledby="confirmTitle" aria-describedby="confirmMessage">
    <form method="dialog" class="confirm-card">
      <h2 id="confirmTitle"></h2>
      <p id="confirmMessage"></p>
      <div class="confirm-actions">
        <button type="submit" value="cancel" id="confirmCancel" class="confirm-cancel" autofocus>취소</button>
        <button type="submit" value="confirm" id="confirmConfirm" class="confirm-confirm">확인</button>
      </div>
    </form>
  </dialog>
`;

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = app!.querySelector<T>(selector);
  if (!element) throw new Error(`화면 요소를 찾을 수 없습니다: ${selector}`);
  return element;
};

function money(value: number): string {
  return `${Math.round(value * 1_000).toLocaleString("ko-KR")}원`;
}

function withJosa(word: string, withBatchim: string, withoutBatchim: string): string {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return `${word}${withoutBatchim}`;
  return `${word}${(code - 0xac00) % 28 === 0 ? withoutBatchim : withBatchim}`;
}

function formatSignedMoney(value: number): string {
  return `${value >= 0 ? "+" : ""}${money(value)}`;
}

function signedPercent(multiplier: number): string {
  const change = Math.round((multiplier - 1) * 1000) / 10;
  return `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

function renderMenus(store: BusinessState): string {
  const module = getIndustryModule(store.businessType);
  return store.menus.map((menu) => {
    const available = canPrepareMenu(store, menu);
    const cost = getMenuCost(menu);
    const name = escapeHtml(menu.name);
    const discounted = isMenuDiscounted(store, menu);
    const effectivePrice = getEffectiveMenuPrice(store, menu);
    return `
      <article class="menu-item ${available ? "" : "unavailable"}">
        <div class="menu-info">
          <strong>${name}</strong>
          <small>${escapeHtml(menu.description)}</small>
          <small>${module.prepLabel} ${menu.cookMinutes}분 · 원가 ${money(cost)} · 예상 마진 ${money(effectivePrice - cost)}</small>
          ${discounted ? `<span class="discount-tag">임박 재료 ${expiryDiscountPercent}% 할인 · 정가 ${money(menu.price)}</span>` : ""}
          ${available ? "" : '<span class="stock-warning">재료 부족으로 판매 불가</span>'}
        </div>
        <div class="menu-price">
          <strong>${money(effectivePrice)}</strong>
          <div class="button-pair compact">
            <button data-menu-price="${menu.id}" data-delta="-0.5" aria-label="${name} 가격 낮추기">−</button>
            <button data-menu-price="${menu.id}" data-delta="0.5" aria-label="${name} 가격 높이기">+</button>
          </div>
          <button class="menu-delete" data-remove-menu="${menu.id}" aria-label="${name} 삭제">삭제</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderIngredients(store: BusinessState): string {
  return INGREDIENTS.map((definition) => {
    const displayName = getModuleIngredientName(store.businessType, definition.id);
    const displayUnit = getModuleIngredientUnit(store.businessType, definition.id);
    const stock = store.ingredients.find((item) => item.id === definition.id)?.quantity ?? 0;
    const capacity = getIngredientCapacity(store, definition);
    const percentage = Math.min(100, (stock / capacity) * 100);
    const nextBatch = store.ingredientBatches
      .filter((batch) => batch.ingredientId === definition.id && batch.quantity > 0)
      .sort((a, b) => a.expiresOn - b.expiresOn)[0];
    const expiryLabel = nextBatch
      ? nextBatch.expiresOn <= store.day
        ? "소비기한 오늘 만료"
        : nextBatch.expiresOn === store.day + 1
          ? "소비기한 내일 만료"
          : `소비기한 ${nextBatch.expiresOn}일차`
      : "재고 없음";
    const rule = store.autoOrderRules.find((item) => item.ingredientId === definition.id);
    const reorderPoint = rule?.reorderPoint ?? 0;
    const orderQuantity = rule?.orderQuantity ?? 0;
    return `
      <article class="ingredient-item">
        <div class="ingredient-top"><strong>${displayName}</strong><span>${stock} / ${capacity} ${displayUnit}</span></div>
        <div class="stock-track"><span style="width:${percentage}%"></span></div>
        <div class="ingredient-bottom">
          <small>구매 단가 ${money(definition.unitCost)} · ${expiryLabel}</small>
          <button data-buy-ingredient="${definition.id}" class="buy-button">즉시 구매</button>
          <button data-order-ingredient="${definition.id}" class="buy-button">납품 주문</button>
        </div>
        <div class="auto-row">
          <label class="auto-toggle"><input type="checkbox" data-auto-toggle="${definition.id}" ${rule?.enabled ? "checked" : ""}> 자동 발주</label>
          <span class="auto-point"><button data-auto-point="${definition.id}" data-auto-delta="-10" aria-label="${displayName} 발주점 낮추기">−</button><small>발주점 ${reorderPoint} · ${orderQuantity}${displayUnit}</small><button data-auto-point="${definition.id}" data-auto-delta="10" aria-label="${displayName} 발주점 높이기">+</button></span>
        </div>
      </article>
    `;
  }).join("");
}

function renderSuppliers(store: BusinessState): string {
  return SUPPLIERS.map((supplier) => {
    const supplierName = getModuleSupplierName(store.businessType, supplier.id);
    const ingredientName = getModuleIngredientName(store.businessType, supplier.ingredientId);
    const status = store.suppliers.find((item) => item.supplierId === supplier.id);
    const unitPrice = status?.unitPrice ?? supplier.unitPrice;
    const reliability = Math.round(status?.reliability ?? supplier.reliability);
    const multiplier = status?.priceMultiplier ?? 1;
    const percent = Math.round((multiplier - 1) * 100);
    const trendClass = percent > 0 ? "price-up" : percent < 0 ? "price-down" : "";
    const trendLabel = percent === 0 ? "기준가" : `기준가 대비 ${percent > 0 ? "+" : ""}${percent}%`;
    const trustClass = reliability < 75 ? "trust-low" : reliability >= 90 ? "trust-high" : "";
    return `
      <article class="supplier-card">
        <div><strong>${supplierName}</strong><small>${ingredientName} · 배송 ${supplier.deliveryDays}일 · <span class="${trustClass}">신뢰도 ${reliability}%</span></small></div>
        <div class="report-result"><strong>${money(unitPrice)}</strong><small class="${trendClass}">${trendLabel}</small></div>
      </article>
    `;
  }).join("");
}

function renderSupplierOrders(store: BusinessState): string {
  const pending = store.supplierOrders.filter((order) => order.status === "pending");
      if (!pending.length) return '<p class="empty-state">예약된 납품이 없어요.</p>';
  return pending.map((order) => {
    const supplierName = getModuleSupplierName(store.businessType, order.supplierId);
    const ingredientName = getModuleIngredientName(store.businessType, order.ingredientId);
    const ingredientUnit = getModuleIngredientUnit(store.businessType, order.ingredientId);
    const delayLabel = order.delayDays > 0 ? ` (예정 ${order.baseArrivesOn}일차, ${order.delayDays}일 지연)` : "";
    return '<article class="supplier-order-row"><div><strong>' +
      supplierName + " · " + ingredientName +
      '</strong><small>' + order.quantity + ingredientUnit +
      " · 주문 " + order.orderedOn + '일차</small></div><div class="report-result"><strong>' +
      order.arrivesOn + "일차 도착" + delayLabel + "</strong><small>" + money(order.totalCost) +
      " 결제 완료</small></div></article>";
  }).join("");
}
interface FinanceTableRow {
  label: string;
  value: string;
  total?: boolean;
  valueClass?: string;
}

interface ReportFact {
  label: string;
  value: string;
  tone?: string;
}

function toneClass(value: number): string {
  return value >= 0 ? "positive" : "negative";
}

function renderFinanceTable(
  rows: readonly FinanceTableRow[],
  labelHeader: string,
  valueHeader: string,
): string {
  const body = rows
    .map(
      (row) =>
        `<tr${row.total ? ' class="total"' : ""}><th scope="row">${row.label}</th><td${row.valueClass ? ` class="${row.valueClass}"` : ""}>${row.value}</td></tr>`,
    )
    .join("");
  return `<div class="finance-table-wrap"><table class="finance-table"><thead><tr><th scope="col">${labelHeader}</th><th scope="col">${valueHeader}</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

function renderReportFacts(facts: readonly ReportFact[]): string {
  const items = facts
    .map(
      (fact) =>
        `<div><dt>${fact.label}</dt><dd${fact.tone ? ` class="${fact.tone}"` : ""}>${fact.value}</dd></div>`,
    )
    .join("");
  return `<dl class="report-facts">${items}</dl>`;
}

function buildAccountingRows(
  accounting: ReturnType<typeof getAccountingSummary>,
  module: ReturnType<typeof getIndustryModule>,
): FinanceTableRow[] {
  return [
    { label: module.revenueLabel, value: money(accounting.revenue) },
    { label: module.materialCostLabel, value: money(accounting.materialCost) },
    { label: module.laborCostLabel, value: money(accounting.laborCost) },
    { label: "자회사 수익", value: money(accounting.subsidiaryIncome) },
    { label: "지역·국가 시장 수익", value: money(accounting.regionalIncome) },
    { label: "임대료", value: money(accounting.rent) },
    { label: "공과금", value: money(accounting.utilities) },
    {
      label: "영업이익",
      value: formatSignedMoney(accounting.operatingProfit),
      total: true,
      valueClass: toneClass(accounting.operatingProfit),
    },
    { label: "이자 비용", value: money(accounting.interestExpense) },
    { label: "세금", value: money(accounting.tax) },
    {
      label: "순이익",
      value: formatSignedMoney(accounting.netProfit),
      total: true,
      valueClass: toneClass(accounting.netProfit),
    },
  ];
}

function buildCashFlowRows(report: DailyReport): FinanceTableRow[] {
  return [
    {
      label: "영업 현금 흐름",
      value: formatSignedMoney(report.operatingCashFlow),
      valueClass: toneClass(report.operatingCashFlow),
    },
    { label: "이자 비용", value: money(report.interestExpense) },
    { label: "세금", value: money(report.tax) },
    { label: "대출 상환", value: money(report.loanRepayment) },
    {
      label: "순현금 변화",
      value: formatSignedMoney(report.netCashFlow),
      total: true,
      valueClass: toneClass(report.netCashFlow),
    },
  ];
}

function renderReport(report: DailyReport): string {
  const module = getIndustryModule(state.businessType);
  const sign = report.netProfit >= 0 ? "+" : "";
  const resultClass = toneClass(report.netProfit);
  const sales = report.menuSales.filter((sale) => sale.sold > 0)
    .map((sale) => `${escapeHtml(sale.menuName)} ${sale.sold}개`).join(" · ") || "판매 없음";
  const expiredCount = report.expiredIngredients.reduce((sum, item) => sum + item.quantity, 0);
  const expiredUnit = report.expiredIngredients[0]
    ? getModuleIngredientUnit(state.businessType, report.expiredIngredients[0].id)
    : "개";
  const wasteLabel = expiredCount > 0
    ? `폐기 ${expiredCount}${expiredUnit} · 손실 ${money(report.expiredCost)}`
    : "폐기 없음";
  const adjustedCount = report.adjustedSales;
  const responseFacts: ReportFact[] = [];
  if (report.discountAmount > 0) {
    responseFacts.push({ label: "임박 할인", value: money(report.discountAmount) });
  }
  if (adjustedCount > 0) {
    responseFacts.push({ label: "긴급 조정 판매", value: `${adjustedCount}개` });
  }
  const managerActions = report.managerActions ?? [];
  const accounting = getAccountingSummary(report);
  const operationFacts: ReportFact[] = [
    { label: "폐기", value: wasteLabel },
    {
      label: module.kitchenLabel,
      value: `${report.kitchenMinutesUsed} / ${report.kitchenMinutesCapacity}분 ${module.prepLabel}${report.kitchenLimited ? " · 처리량 한도" : ""}`,
    },
    { label: "위생", value: `${report.hygieneAfter.toFixed(1)} / 100` },
    { label: "서비스", value: `${report.serviceScore} / 100` },
    { label: "예상 대기", value: `${report.waitMinutes}분` },
    { label: "리뷰 평점", value: `${report.reviewRating.toFixed(1)} / 5` },
    { label: "매장 등급", value: escapeHtml(report.storeGrade) },
    { label: "누적 리뷰", value: `${report.brandReviewCount}개` },
    { label: "브랜드 평점", value: `${report.brandAverageRating.toFixed(1)} / 5` },
    ...responseFacts,
  ];
  const expansionFacts: ReportFact[] = [];
  if (managerActions.length) {
    expansionFacts.push({ label: "매니저 자동 운영", value: managerActions.map(escapeHtml).join(" · ") });
  }
  for (const branch of report.branchResults ?? []) {
    expansionFacts.push({
      label: `${escapeHtml(branch.branchName)} (${escapeHtml(branch.districtName)})`,
      value: `손익 ${formatSignedMoney(branch.netProfit)} · 매출 ${money(branch.revenue)} · ${module.customerLabel} ${branch.customersServed}${module.customerUnit}`,
    });
  }
  const franchiseResults = report.franchiseResults ?? [];
  const royaltyIncome = report.royaltyIncome ?? 0;
  const leftCount = franchiseResults.filter((item) => item.left).length;
  if (royaltyIncome > 0 || franchiseResults.length > 0) {
    expansionFacts.push({
      label: "프랜차이즈",
      value: `로열티 ${formatSignedMoney(royaltyIncome)} · 가맹점 ${franchiseResults.length - leftCount}곳${leftCount > 0 ? ` · 계약 종료 ${leftCount}곳` : ""}`,
    });
  }
  const subsidiaryResults = report.subsidiaryResults ?? [];
  const subsidiaryIncome = report.subsidiaryIncome ?? 0;
  if (subsidiaryResults.length) {
    expansionFacts.push({
      label: "자회사",
      value: `수익 ${formatSignedMoney(subsidiaryIncome)} · ${subsidiaryResults
        .map((result) => `${escapeHtml(result.name)} ${formatSignedMoney(result.profit)}`)
        .join(" · ")}`,
    });
  }
  const regionalResults = report.regionalResults ?? [];
  const regionalIncome = report.regionalIncome ?? 0;
  if (regionalResults.length) {
    expansionFacts.push({
      label: "지역·국가 시장",
      value: `수익 ${formatSignedMoney(regionalIncome)} · ${regionalResults
        .map((result) => `${escapeHtml(result.name)}(${escapeHtml(result.country)}) ${formatSignedMoney(result.profit)}`)
        .join(" · ")}`,
    });
  }
  const deliveryLabel = report.deliveredOrders.length
    ? report.deliveredOrders
        .map(
          (delivery) =>
            delivery.supplierName +
            "에서 " +
            delivery.quantity +
            getModuleIngredientUnit(state.businessType, delivery.ingredientId) +
            " 납품" +
            ((delivery.delayDays ?? 0) > 0 ? ` (${delivery.delayDays}일 지연)` : ""),
        )
        .join(" · ")
    : "오늘 도착한 납품 없음";
  expansionFacts.push({ label: "납품", value: deliveryLabel });
  const autoOrders = report.autoOrders ?? [];
  if (autoOrders.length) {
    const autoOrderLabel = autoOrders
      .map((order) => {
        const ingredientName = getModuleIngredientName(state.businessType, order.ingredientId);
        const ingredientUnit = getModuleIngredientUnit(state.businessType, order.ingredientId);
        return `${order.supplierName} ${ingredientName} ${order.quantity}${ingredientUnit} · ${order.arrivesOn}일차 도착${(order.delayDays ?? 0) > 0 ? ` (${order.delayDays}일 지연)` : ""}`;
      })
      .join(" · ");
    expansionFacts.push({ label: "자동 발주", value: escapeHtml(autoOrderLabel) });
  }
  const reviewLines = report.reviews
    .map((review) => `<p class="review-line">★ ${review.rating.toFixed(1)} · ${escapeHtml(review.comment)} — ${escapeHtml(review.author)}</p>`)
    .join("");
  const accountingRows = buildAccountingRows(accounting, module);
  const cashRows = buildCashFlowRows(report);
  const detailLabels = ["손익", "현금 흐름", "운영", "거래", ...(reviewLines ? ["리뷰"] : [])].join(" · ");
  const reportOpen = openReportDays.has(report.day);
  return `
    <article class="report-row" data-report-day="${report.day}">
      <div class="report-head">
        <div class="report-title">
          <strong>제 ${report.day}일 영업</strong>
          <small class="report-sales">${sales}</small>
        </div>
        <div class="report-result">
          <span class="report-result-label">순이익</span>
          <strong class="${resultClass}">${sign}${money(report.netProfit)}</strong>
          <small>${module.revenueLabel} ${money(report.revenue)}</small>
        </div>
      </div>
      <dl class="report-metrics">
        <div><dt>${module.customerLabel}</dt><dd>${report.customersServed}${module.customerUnit} / 예상 ${report.customersWanted}${module.customerUnit}</dd></div>
        <div><dt>영업이익</dt><dd class="${toneClass(accounting.operatingProfit)}">${formatSignedMoney(accounting.operatingProfit)}</dd></div>
        <div><dt>현금 순변화</dt><dd class="${toneClass(report.netCashFlow)}">${formatSignedMoney(report.netCashFlow)}</dd></div>
        <div><dt>리뷰 평점</dt><dd>${report.reviewRating.toFixed(1)} / 5</dd></div>
      </dl>
      <details class="report-details" data-report-details="${report.day}"${reportOpen ? " open" : ""}>
        <summary><span>상세 보기</span><small>${detailLabels}</small></summary>
        <div class="report-detail-body">
          <div class="report-detail-grid">
            <section class="report-detail-section"><h3>손익</h3>${renderFinanceTable(accountingRows, "항목", "금액")}</section>
            <section class="report-detail-section"><h3>현금 흐름</h3>${renderFinanceTable(cashRows, "항목", "금액")}</section>
          </div>
          <section class="report-detail-section"><h3>운영</h3>${renderReportFacts(operationFacts)}</section>
          <section class="report-detail-section"><h3>거래 · 확장</h3>${renderReportFacts(expansionFacts)}</section>
          ${reviewLines ? `<section class="report-detail-section"><h3>리뷰 ${report.reviews.length}개</h3><div class="report-reviews">${reviewLines}</div></section>` : ""}
        </div>
      </details>
    </article>
  `;
}

function renderFinancePanel(): string {
  const finance = state.finance;
  const loan = finance.loan;
  const limit = getCreditLimit(state);
  const latest = state.history[0];
  const effectiveRate = getLoanDailyInterestRate(state);
  const dailyInterest = loan ? Math.round(loan.principal * effectiveRate * 100) / 100 : 0;
  const loanControls = loan
    ? `
      <div class="finance-loan">
        <div class="branch-top"><strong>대출 잔액 ${money(loan.principal)}</strong><span>${loan.borrowedOn}일차 대출 · 하루 이자 ${money(dailyInterest)}</span></div>
        <small>기준 금리 ${state.macro.interestRate.toFixed(2)}% 반영 · 하루 이자율 ${(effectiveRate * 100).toFixed(3)}%</small>
        <label class="toggle-row"><input type="checkbox" data-toggle-auto-repay ${finance.autoRepay ? "checked" : ""}><span><b>매일 자동 상환</b><small>영업 후 ${money(FINANCE_POLICY.autoRepayReserve)}을 남기고 남는 현금으로 대출을 갚아요.</small></span></label>
        <div class="finance-open-row">
          <input id="repayAmount" type="number" min="500000" step="100000" value="500000" aria-label="상환 금액(원)">
          <button class="buy-button" data-repay-loan>대출 상환</button>
        </div>
      </div>
    `
    : `
      <div class="finance-loan">
        <div class="branch-top"><strong>대출 없음</strong><span>대출 한도 ${money(limit)}</span></div>
        <div class="finance-open-row">
          <input id="loanAmount" type="number" min="${FINANCE_POLICY.minLoan * 1_000}" max="${limit * 1_000}" step="500000" value="2000000" aria-label="대출 금액(원)">
          <button class="buy-button" data-take-loan>대출 받기</button>
        </div>
        <small>하루 이자율 ${(effectiveRate * 100).toFixed(3)}% · 이자는 매일 비용으로 빠지고 세금에서 차감돼요.</small>
      </div>
    `;
  const module = getIndustryModule(state.businessType);
  const accounting = latest ? getAccountingSummary(latest) : null;
  const accountingTable = accounting
    ? renderFinanceTable(buildAccountingRows(accounting, module), "손익 항목", "최근 영업")
    : '<p class="empty-state">하루 영업을 마치면 손익이 기록돼요.</p>';
  const flowTable = latest
    ? renderFinanceTable(buildCashFlowRows(latest), "현금 흐름 항목", "최근 영업")
    : '<p class="empty-state">하루 영업을 마치면 현금 흐름이 기록돼요.</p>';
  return `
    <div class="hq-summary">
      <div><small>대출 한도</small><strong>${money(limit)}</strong></div>
      <div><small>누적 이자</small><strong>${money(finance.totalInterestPaid)}</strong></div>
      <div><small>누적 세금</small><strong>${money(finance.totalTaxPaid)}</strong></div>
    </div>
    <div class="franchise-toolbar">
      ${loanControls}
      <small class="hint">누적 대출 ${money(finance.totalBorrowed)} · 누적 상환 ${money(finance.totalRepaid)}</small>
    </div>
    <div class="finance-tables">
      <section class="hq-card finance-flow">
        <div class="branch-top"><strong>손익 요약</strong><span>${escapeHtml(module.operationName)} · 최근 본점 영업</span></div>
        ${accountingTable}
      </section>
      <section class="hq-card finance-flow">
        <div class="branch-top"><strong>현금 흐름</strong><span>본점 최근 영업 기준</span></div>
        ${flowTable}
      </section>
    </div>
  `;
}

function renderAcquisitionPanel(): string {
  const acquisition = state.acquisition;
  const targets = ACQUISITION_TARGETS.map((target) => {
    const owned = acquisition.subsidiaries.find((item) => item.id === target.id);
    const forecast = getSubsidiaryForecast(state, target);
    const typeName = getBusinessType(target.businessType).name;
    const forecastLabel = `${typeName} · 필요 평판 ${target.requiredReputation} · 예상 하루 매출 ${money(forecast.revenue)} · 예상 하루 수익 ${money(forecast.profit)}`;
    if (owned) {
      return `
        <article class="franchise-item acquisition-item">
          <div class="branch-top"><strong>${escapeHtml(target.name)}</strong><span>${owned.acquiredOn}일차 인수 · ${money(owned.purchasePrice)}</span></div>
          <small>${forecastLabel}</small>
          <small>최근 수익 ${money(owned.lastProfit)} · 누적 수익 ${money(owned.totalProfit)}</small>
        </article>
      `;
    }
    return `
      <article class="franchise-item acquisition-item">
        <div class="branch-top"><strong>${escapeHtml(target.name)}</strong><span>${typeName} · 인수 ${money(target.askingPrice)}</span></div>
        <small>${escapeHtml(target.description)}</small>
        <small>${forecastLabel}</small>
        <button class="buy-button" data-acquire-company="${target.id}">기업 인수 · ${money(target.askingPrice)}</button>
      </article>
    `;
  }).join("");
  const note = state.headquarters.established
    ? "자회사는 매일 수익을 내고, 물류 단계와 평판이 높을수록 수익이 늘어요."
    : "기업 인수는 본사를 설립한 뒤 시작할 수 있어요.";
  return `
    <div class="hq-summary">
      <div><small>자회사</small><strong>${acquisition.subsidiaries.length}곳</strong></div>
      <div><small>누적 인수 금액</small><strong>${money(acquisition.totalInvested)}</strong></div>
      <div><small>누적 자회사 수익</small><strong>${money(acquisition.totalSubsidiaryProfit)}</strong></div>
    </div>
    <p class="hint">${note}</p>
    <div class="franchise-list">${targets}</div>
  `;
}

function renderRegionPanel(): string {
  const macro = state.macro;
  const expansion = state.marketExpansion;
  const phaseLabels = { expansion: "확장", stable: "안정", slowdown: "둔화", recession: "침체" } as const;
  const demandMultiplier = getMacroDemandMultiplier(macro);
  const enteredCount = expansion.regions.filter((item) => item.entered).length;
  const regions = MARKET_REGIONS.map((region) => {
    const current = expansion.regions.find((item) => item.regionId === region.id);
    const forecast = getRegionMarketForecast(state, region);
    const forecastLabel = `예상 하루 매출 ${money(forecast.revenue)} · 예상 하루 수익 ${money(forecast.profit)}${forecast.tariff > 0 ? ` · 관세 ${money(forecast.tariff)}` : ""}`;
    if (current?.entered) {
      return `
        <article class="franchise-item region-item">
          <div class="branch-top"><strong>${escapeHtml(region.name)}</strong><span>${escapeHtml(region.country)} · ${current.enteredOn ?? 0}일차 진출</span></div>
          <small>${escapeHtml(region.description)}</small>
          <small>최근 매출 ${money(current.lastRevenue)} · 최근 수익 ${money(current.lastProfit)} · 누적 수익 ${money(current.totalProfit)}</small>
          <small>${forecastLabel}</small>
        </article>
      `;
    }
    return `
      <article class="franchise-item region-item">
        <div class="branch-top"><strong>${escapeHtml(region.name)}</strong><span>${escapeHtml(region.country)} · ${region.domestic ? "국내" : "해외"}</span></div>
        <small>${escapeHtml(region.description)}</small>
        <small>진출비 ${money(region.entryCost)} · 필요 평판 ${region.requiredReputation} · 관세 ${Math.round(region.tariffRate * 100)}%</small>
        <small>${forecastLabel}</small>
        <button class="buy-button" data-enter-region="${region.id}">시장 진출 · ${money(region.entryCost)}</button>
      </article>
    `;
  }).join("");
  const note = state.headquarters.established
    ? "거시 지표는 공급 단가·이자·인건비에 반영되고, 진출 시장은 매일 수익을 내요."
    : "본사를 설립하면 진출할 수 있어요. 물가·금리·실업률은 비용에 반영돼요.";
  return `
    <div class="hq-summary">
      <div><small>경기 국면</small><strong>${phaseLabels[macro.phase]}</strong></div>
      <div><small>GDP 성장률</small><strong>${macro.gdpGrowth.toFixed(1)}%</strong></div>
      <div><small>소비자 심리 지수</small><strong>${macro.consumerConfidence}</strong></div>
    </div>
    <div class="district-stats">
      <div><small>물가 상승률</small><strong>${macro.inflationRate.toFixed(1)}%</strong></div>
      <div><small>기준 금리</small><strong>${macro.interestRate.toFixed(2)}%</strong></div>
      <div><small>실업률</small><strong>${macro.unemploymentRate.toFixed(1)}%</strong></div>
      <div><small>내수 수요 보정</small><strong>${(demandMultiplier * 100).toFixed(1)}%</strong></div>
      <div><small>공급 단가 영향</small><strong>${signedPercent(getInflationPriceMultiplier(macro))}</strong></div>
      <div><small>대출 이자 영향</small><strong>${signedPercent(getInterestRateMultiplier(macro))}</strong></div>
      <div><small>인건비 영향</small><strong>${signedPercent(getLaborCostMultiplier(macro))}</strong></div>
    </div>
    <div class="hq-summary">
      <div><small>진출 시장</small><strong>${enteredCount} / ${MARKET_REGIONS.length}개</strong></div>
      <div><small>누적 진출 비용</small><strong>${money(expansion.totalInvested)}</strong></div>
      <div><small>누적 시장 수익</small><strong>${money(expansion.totalRegionalProfit)}</strong></div>
    </div>
    <p class="hint">${note}</p>
    <div class="franchise-list">${regions}</div>
  `;
}

function renderFranchisePanel(): string {
  const franchise = state.franchise;
  if (!franchise.established) {
    return `
      <div class="hq-card">
        <p class="hint">프랜차이즈 설립비 ${money(FRANCHISE_POLICY.openingCost)} · 열면 매일 로열티를 받아요.</p>
        <button class="buy-button" data-establish-franchise ${state.headquarters.established ? "" : "disabled"} title="${state.headquarters.established ? "" : "본사를 먼저 설립해야 해요."}">프랜차이즈 설립 · ${money(FRANCHISE_POLICY.openingCost)}</button>
        <small>${state.headquarters.established ? "가맹점을 모집하면 가맹비와 매일 로열티를 받아요." : "본사를 먼저 설립해야 프랜차이즈를 열 수 있어요."}</small>
      </div>
    `;
  }
  const ratePercent = Math.round(franchise.royaltyRate * 100);
  const canRecruit = franchise.franchisees.length < FRANCHISE_POLICY.maxFranchisees;
  const items = franchise.franchisees
    .map((item) => {
      const district = DISTRICTS.find((entry) => entry.id === item.districtId);
      const expectedRevenue = getFranchiseDailyRevenue(state, item.districtId);
      const expectedRoyalty = Math.round(expectedRevenue * franchise.royaltyRate * 100) / 100;
      return `
        <article class="franchise-item">
          <div class="branch-top"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(district?.name ?? item.districtId)} · ${item.joinedOn}일차 가입</span></div>
          <small>만족도 ${item.satisfaction.toFixed(1)} / 100 · 하루 예상 매출 ${money(expectedRevenue)} · 예상 로열티 ${money(expectedRoyalty)}</small>
          <small>누적 로열티 ${money(item.totalRoyalties)} · 최근 로열티 ${money(item.lastRoyalty)}</small>
          <button class="menu-delete" data-terminate-franchisee="${item.id}" aria-label="${escapeHtml(item.name)} 계약 해지">계약 해지</button>
        </article>
      `;
    })
    .join("");
  return `
    <div class="hq-summary">
      <div><small>로열티 비율</small><strong>${ratePercent}%</strong></div>
      <div><small>가맹점</small><strong>${franchise.franchisees.length} / ${FRANCHISE_POLICY.maxFranchisees}곳</strong></div>
      <div><small>누적 로열티</small><strong>${money(franchise.totalRoyalties)}</strong></div>
    </div>
    <div class="franchise-toolbar">
      <div class="franchise-rate">
        <span><b>로열티 비율</b><small>${Math.round(FRANCHISE_POLICY.minRoyaltyRate * 100)}~${Math.round(FRANCHISE_POLICY.maxRoyaltyRate * 100)}%</small></span>
        <span>
          <button type="button" data-royalty-delta="-0.01" aria-label="로열티 비율 낮추기" title="${franchise.royaltyRate <= FRANCHISE_POLICY.minRoyaltyRate ? `최소 ${Math.round(FRANCHISE_POLICY.minRoyaltyRate * 100)}%예요.` : ""}" ${franchise.royaltyRate <= FRANCHISE_POLICY.minRoyaltyRate ? "disabled" : ""}>−</button>
          <strong>${ratePercent}%</strong>
          <button type="button" data-royalty-delta="0.01" aria-label="로열티 비율 높이기" title="${franchise.royaltyRate >= FRANCHISE_POLICY.maxRoyaltyRate ? `최대 ${Math.round(FRANCHISE_POLICY.maxRoyaltyRate * 100)}%예요.` : ""}" ${franchise.royaltyRate >= FRANCHISE_POLICY.maxRoyaltyRate ? "disabled" : ""}>+</button>
        </span>
      </div>
      <div class="franchise-open-row">
        <select id="franchiseDistrict" aria-label="가맹점 상권">
          ${DISTRICTS.map((district) => `<option value="${district.id}" ${district.id === STARTING_DISTRICT_ID ? "selected" : ""}>${escapeHtml(district.name)}</option>`).join("")}
        </select>
        <button class="buy-button" data-recruit-franchisee ${canRecruit ? "" : "disabled"} title="${canRecruit ? "" : `가맹점은 최대 ${FRANCHISE_POLICY.maxFranchisees}곳까지 운영할 수 있어요.`}">가맹점 모집 · ${money(FRANCHISE_POLICY.recruitingCost)}</button>
      </div>
      <small class="hint">가맹비 ${money(FRANCHISE_POLICY.franchiseFee)} · 로열티 ${ratePercent}% · 만족도 ${FRANCHISE_POLICY.leaveThreshold} 미만이면 계약이 끝나요.</small>
      <small class="hint">누적 가맹비 수입 ${money(franchise.totalFees)} · 누적 모집비 ${money(franchise.totalRecruitingCosts)}</small>
    </div>
    <div class="franchise-list">
      ${items || '<p class="empty-state">아직 가맹점이 없어요. 상권을 골라 모집해 보세요.</p>'}
    </div>
  `;
}

function renderHqPanel(): string {
  if (!state.headquarters.established) {
    return `
      <div class="hq-card">
        <p class="hint">본사 설립비 ${money(HEADQUARTERS_POLICY.openingCost)} · 2호점을 열면 세울 수 있어요.</p>
        <button class="buy-button" data-establish-hq ${state.secondBranch ? "" : "disabled"} title="${state.secondBranch ? "" : "2호점을 먼저 열어야 해요."}">본사 설립 · ${money(HEADQUARTERS_POLICY.openingCost)}</button>
        <small>${state.secondBranch ? "본사를 세우면 공동 구매와 물류 시설에 투자할 수 있어요." : "2호점을 먼저 열어야 본사를 세울 수 있어요."}</small>
      </div>
    `;
  }
  const level = getLogisticsLevel(state);
  const next = LOGISTICS_LEVELS.find((item) => item.level === level.level + 1);
  return `
    <div class="hq-summary">
      <div><small>공동 구매 할인</small><strong>${Math.round(level.purchaseDiscount * 100)}%</strong></div>
      <div><small>창고 한도 보너스</small><strong>+${Math.round(level.capacityBonus * 100)}%</strong></div>
      <div><small>납품 단축</small><strong>${level.deliverySpeedup}일</strong></div>
    </div>
    <div class="hq-card">
      <div class="branch-top"><strong>${escapeHtml(level.name)}</strong><span>본사 설립 완료</span></div>
      <small>${escapeHtml(level.description)}</small>
      <button class="buy-button" data-upgrade-logistics ${next ? "" : "disabled"} title="${next ? "" : "물류 시설이 이미 최고 단계예요."}">${next ? `${escapeHtml(next.name)} 투자 · ${money(next.upgradeCost)}` : "최고 단계"}</button>
    </div>
  `;
}

function renderBranchPanel(): string {
  const branch = state.secondBranch;
  if (!branch) {
    return `
      <div class="branch-opening">
        <p class="hint">개설비 ${money(SECOND_STORE_POLICY.openingCost)} · 다른 상권에서 독립 재고·직원·시설로 영업해요.</p>
        <div class="branch-open-row">
          <select id="branchDistrict" aria-label="2호점 상권">
            ${DISTRICTS.map((district) => `<option value="${district.id}" ${district.id === STARTING_DISTRICT_ID ? "selected" : ""}>${escapeHtml(district.name)} (임대 ${money(district.dailyRent)})</option>`).join("")}
          </select>
          <button class="buy-button" data-open-branch>2호점 개설 · ${money(SECOND_STORE_POLICY.openingCost)}</button>
        </div>
      </div>
    `;
  }
  const district = getDistrict(branch);
  const latest = branch.history[0];
  const mainLatest = state.history[0];
  const mainClass = mainLatest ? (mainLatest.netProfit >= 0 ? "positive" : "negative") : "";
  const branchClass = latest ? (latest.netProfit >= 0 ? "positive" : "negative") : "";
  const plRow = (label: string, value: string, total = false): string =>
    `<div class="branch-pl-row${total ? " total" : ""}"><span>${label}</span><strong>${value}</strong></div>`;
  const detail = latest
    ? [
        plRow("매출", money(latest.revenue)),
        plRow("재료비", money(latest.ingredientCost)),
        plRow("인건비", money(latest.wages)),
        plRow("임대료", money(latest.rent)),
        plRow("공과금", money(latest.utilities)),
        plRow("세금", money(latest.tax)),
        plRow("영업 순이익", formatSignedMoney(latest.netProfit), true),
      ].join("")
    : '<p class="empty-state">아직 2호점 영업 기록이 없어요.</p>';
  return `
    <div class="branch-summary">
      <div><small>본점 최근 순이익</small><strong class="${mainClass}">${mainLatest ? formatSignedMoney(mainLatest.netProfit) : "-"}</strong><small>본점 누적 ${formatSignedMoney(state.totalNetProfit)}</small></div>
      <div><small>2호점 최근 순이익</small><strong class="${branchClass}">${latest ? formatSignedMoney(latest.netProfit) : "-"}</strong><small>누적 ${formatSignedMoney(branch.totalNetProfit)}</small></div>
    </div>
    <div class="branch-detail">
      <div class="branch-top"><strong>${escapeHtml(branch.businessName)} · ${escapeHtml(district.name)}</strong><span>${latest ? `최근 ${latest.day}일차 영업` : "영업 전"} · 누적 매출 ${money(branch.totalRevenue)}</span></div>
      ${detail}
    </div>
  `;
}

function renderManager(store: BusinessState): string {
  if (!store.manager) {
    return `
      <div class="manager-empty">
        <small>아직 매니저가 없어요. 고용비 ${money(MANAGER_POLICY.hiringCost)} · 하루 급여 ${money(MANAGER_POLICY.dailyWage)}</small>
        <button class="buy-button" data-hire-manager>매니저 고용 · ${money(MANAGER_POLICY.hiringCost)}</button>
      </div>
    `;
  }
  const active = isAutoManageActive(store);
  return `
    <div class="manager-card">
      <div class="manager-top"><strong>${escapeHtml(store.manager.name)} 매니저</strong><small>하루 ${money(store.manager.dailyWage)} · ${store.manager.hiredOn}일차 고용</small></div>
      <label class="toggle-row"><input type="checkbox" data-toggle-auto-manage ${store.autoManage ? "checked" : ""}><span><b>매장 자동 운영</b><small>${active ? `자동 운영 중: 위생이 ${MANAGER_POLICY.autoCleanThreshold} 미만이면 청소·할인·긴급 조정을 처리해요.` : "켜면 매니저가 청소·임박 할인·긴급 조정을 대신해요."}</small></span></label>
      <button class="menu-delete" data-dismiss-manager>매니저 해고</button>
    </div>
  `;
}

function renderGrades(): string {
  const current = getStoreGrade(state);
  const gradeNames = getIndustryModule(state.businessType).gradeNames;
  const module = getIndustryModule(state.businessType);
  return STORE_GRADES.map((grade) => {
    const active = grade.level === current.level;
    return `
      <article class="grade-item ${active ? "current" : ""} ${grade.level < current.level ? "reached" : ""}">
        <div class="grade-top"><strong>${grade.level}등급 · ${escapeHtml(gradeNames[grade.level - 1] ?? grade.name)}</strong><span>평판 ${grade.minReputation}+</span></div>
        <small>${module.customerLabel} +${Math.round(grade.demandBonus * 100)}% · 리뷰 평점 +${grade.reviewBonus.toFixed(1)}${active ? " · 현재 등급" : ""}</small>
      </article>
    `;
  }).join("");
}

function renderFacilities(store: BusinessState): string {
  const module = getIndustryModule(store.businessType);
  const seat = getSeatUpgrade(store);
  const nextSeat = SEAT_UPGRADES.find((item) => item.level === seat.level + 1);
  const kitchen = getKitchenEquipment(store);
  const nextKitchen = KITCHEN_EQUIPMENT.find((item) => item.level === kitchen.level + 1);
  const interior = getInteriorUpgrade(store);
  const nextInterior = INTERIOR_UPGRADES.find((item) => item.level === interior.level + 1);
  return `
    <article class="facility-item">
      <div class="facility-top"><strong>${module.seatLabel} · ${seat.name}</strong><span>기본 ${seat.seats} · 하루 ${getSeatCapacity(store)}${module.customerUnit}</span></div>
      <small>${withJosa(module.seatLabel, "이", "가")} 많을수록 하루 ${module.customerLabel} 한도가 늘어요.</small>
      <button class="buy-button" data-upgrade-facility="seat" ${nextSeat ? "" : "disabled"} title="${nextSeat ? "" : "이미 최고 단계예요."}">${nextSeat ? `${nextSeat.name} · ${money(nextSeat.upgradeCost)}` : "최고 단계"}</button>
    </article>
    <article class="facility-item">
      <div class="facility-top"><strong>${module.kitchenLabel} · ${kitchen.name}</strong><span>하루 ${getKitchenCapacity(store)}분</span></div>
      <small>${module.prepLabel} 처리 한도가 늘어요.</small>
      <button class="buy-button" data-upgrade-facility="kitchen" ${nextKitchen ? "" : "disabled"} title="${nextKitchen ? "" : "이미 최고 단계예요."}">${nextKitchen ? `${nextKitchen.name} · ${money(nextKitchen.upgradeCost)}` : "최고 단계"}</button>
    </article>
    <article class="facility-item">
      <div class="facility-top"><strong>${module.interiorLabel} · ${interior.name}</strong><span>${module.customerLabel} +${Math.round(interior.demandBonus * 100)}% · 리뷰 +${interior.reviewBonus.toFixed(1)}</span></div>
      <small>${module.customerLabel} 수요와 리뷰 평점이 높아져요.</small>
      <button class="buy-button" data-upgrade-facility="interior" ${nextInterior ? "" : "disabled"} title="${nextInterior ? "" : "이미 최고 단계예요."}">${nextInterior ? `${nextInterior.name} · ${money(nextInterior.upgradeCost)}` : "최고 단계"}</button>
    </article>
  `;
}

function renderDistricts(store: BusinessState): string {
  return DISTRICTS.map((district) => {
    const current = district.id === store.districtId;
    const name = escapeHtml(district.name);
    return `
      <article class="district-card ${current ? "current" : ""}">
        <div class="district-top">
          <strong>${name}${current ? '<span class="current-tag">현재</span>' : ""}</strong>
          <button class="buy-button" data-move-district="${district.id}" ${current ? "disabled" : ""} title="${current ? "지금 영업 중인 상권이에요." : ""}">${current ? "현재 상권" : `이전 ${money(DISTRICT_POLICY.movingCost)}`}</button>
        </div>
        <small>${escapeHtml(district.description)}</small>
        <small>유동 ${district.footTraffic.toFixed(2)}× · 소비력 ${district.spendingPower.toFixed(2)}× · 경쟁 ${district.competition.toFixed(2)}× · 임대 ${money(district.dailyRent)}</small>
      </article>
    `;
  }).join("");
}

function renderStaff(store: BusinessState): string {
  return store.employees.map((employee) => {
    const roleName = getStaffRoleName(store.businessType, employee.role);
    const name = escapeHtml(employee.name);
    return `
      <article class="staff-item">
        <div class="staff-top">
          <strong>${name}<span class="role-tag role-${employee.role}">${escapeHtml(roleName)}</span></strong>
          <small>하루 ${money(employee.dailyWage)}</small>
        </div>
        <div class="staff-stats">
          <small>숙련도 ${employee.skill.toFixed(1)} / 100</small>
          <small>만족도 ${employee.satisfaction.toFixed(1)} / 100</small>
        </div>
        <div class="staff-actions">
          <span class="staff-wage">
            <button data-staff-wage="${employee.id}" data-delta="-${STAFF_POLICY.wageStep}" aria-label="${name} 급여 낮추기">−</button>
            <small>급여 조정</small>
            <button data-staff-wage="${employee.id}" data-delta="${STAFF_POLICY.wageStep}" aria-label="${name} 급여 높이기">+</button>
          </span>
          <button data-train-staff="${employee.id}" class="buy-button" ${employee.skill >= 100 ? "disabled" : ""} title="${employee.skill >= 100 ? "이미 최고 숙련도예요." : ""}">교육 ${money(STAFF_POLICY.trainingCost)}</button>
          <button data-dismiss-staff="${employee.id}" class="menu-delete" aria-label="${name} 해고">해고</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderGoalPanel(goals: GoalProgress[]): string {
  const currentIndex = goals.findIndex((goal) => !goal.completed);
  const current = currentIndex >= 0 ? goals[currentIndex] : null;
  const currentBlock = current
    ? `
      <div class="goal-current">
        <div class="goal-current-top"><span class="goal-step">현재 목표</span><strong>${escapeHtml(current.title)}</strong></div>
        <p class="hint">${escapeHtml(current.description)}</p>
        <div class="grade-progress"><span style="width:${current.percent}%"></span></div>
        <div class="goal-progress-row"><small>${escapeHtml(current.valueLabel)}</small><small>${current.percent}%</small></div>
      </div>
    `
    : `
      <div class="goal-current all-done">
        <div class="goal-current-top"><span class="goal-step">모든 목표 달성</span><strong>기업 확장 완료</strong></div>
        <p class="hint">모든 목표를 달성했어요. 이제 마음껏 키워 보세요.</p>
      </div>
    `;
  const list = goals
    .map((goal, index) => {
      const statusClass = goal.completed ? "completed" : index === currentIndex ? "current" : "upcoming";
      const statusLabel = goal.completed ? "완료" : index === currentIndex ? "진행 중" : "예정";
      return `
        <article class="goal-item ${statusClass}">
          <div class="goal-top"><strong>${index + 1}. ${escapeHtml(goal.title)}</strong><span class="goal-status">${statusLabel}</span></div>
          <small>${escapeHtml(goal.completed ? "달성" : goal.valueLabel)}</small>
        </article>
      `;
    })
    .join("");
  return `${currentBlock}<div class="goal-list">${list}</div>`;
}

function renderRecoveryList(tips: RecoveryTip[]): string {
  if (!tips.length) {
    return '<p class="empty-state">지금은 조치할 회복 항목이 없어요.</p>';
  }
  return tips
    .map(
      (tip) => `
        <article class="recovery-item">
          <div><strong>${escapeHtml(tip.title)}</strong><small>${escapeHtml(tip.detail)}</small></div>
          ${tip.targetId ? `<a class="recovery-link" href="#${tip.targetId}">${escapeHtml(tip.actionLabel ?? "확인")}</a>` : ""}
        </article>
      `,
    )
    .join("");
}

function renderRiskPanel(health: FinancialHealth, tips: RecoveryTip[]): string {
  const coverageLabel =
    health.cash < 0
      ? `연속 마이너스 ${health.negativeCashDays} / ${BANKRUPTCY_POLICY.maxNegativeCashDays}일`
      : `고정비 ${health.fixedCostCoverageDays.toFixed(1)}일분`;
  return `
    <div class="hq-summary">
      <div><small>보유 현금</small><strong>${money(health.cash)}</strong></div>
      <div><small>하루 고정비</small><strong>${money(health.dailyFixedCost)}</strong></div>
      <div><small>현금 여유</small><strong>${coverageLabel}</strong></div>
    </div>
    <p class="risk-message risk-${health.level}">${escapeHtml(health.message)}</p>
    <h3 class="subheading">회복 방법 안내</h3>
    <div class="recovery-list">${renderRecoveryList(tips)}</div>
  `;
}

function renderStoreTabs(): void {
  const container = $<HTMLDivElement>("#storeTabs");
  const branch = state.secondBranch;
  if (!branch && activeStore === "branch") activeStore = "main";
  const current: StoreTab = activeStore === "branch" && branch ? "branch" : "main";
  container.innerHTML = `
    <button type="button" role="tab" class="store-tab ${current === "main" ? "active" : ""}" data-store-tab="main" aria-selected="${current === "main"}">
      <span class="store-tab-label">본점</span>
      <small>${escapeHtml(state.businessName)} · ${escapeHtml(getDistrict(state).name)}</small>
    </button>
    <button type="button" role="tab" class="store-tab ${current === "branch" ? "active" : ""}" data-store-tab="branch" aria-selected="${current === "branch"}" ${branch ? "" : "disabled"} title="${branch ? "" : "2호점을 개설하면 이용할 수 있어요."}">
      <span class="store-tab-label">2호점</span>
      <small>${branch ? `${escapeHtml(branch.businessName)} · ${escapeHtml(getDistrict(branch).name)}` : "아직 문을 열지 않았어요"}</small>
    </button>
  `;
}

function renderQuickControls(store: BusinessState): void {
  const snapshot = store.yesterdaySettings;
  const yesterdayHint = $<HTMLElement>("#yesterdaySettingsHint");
  const repeatButton = $<HTMLButtonElement>("#repeatYesterday");
  if (snapshot) {
    const enabledRules = snapshot.autoOrderRules.filter((rule) => rule.enabled).length;
    const expiryLabel = snapshot.discountExpiring || snapshot.emergencyMenuAdjust ? "사용" : "사용 안 함";
    yesterdayHint.textContent = `${snapshot.day}일차 설정 · 메뉴 ${Object.keys(snapshot.menuPrices).length}개 가격 · 임박 대응 ${expiryLabel} · 자동 발주 ${enabledRules}개`;
  } else {
    yesterdayHint.textContent = "하루 영업을 마치면 그날 설정이 저장돼요.";
  }
  const closed = state.closedOn !== null;
  repeatButton.disabled = !snapshot || closed;
  repeatButton.title = closed ? "폐업한 뒤에는 사용할 수 없어요." : !snapshot ? "하루 영업을 마치면 사용할 수 있어요." : "";

  const recommendations = getRecommendedOrders(store);
  const estimatedTotal = Math.round(recommendations.reduce((sum, item) => sum + item.estimatedCost, 0) * 100) / 100;
  const costLabel = $<HTMLElement>("#recommendedOrderCost");
  const orderText = $<HTMLElement>("#recommendedOrderText");
  const orderButton = $<HTMLButtonElement>("#orderRecommended");
  if (recommendations.length) {
    const summary = recommendations
      .map((item) => `${getModuleIngredientName(store.businessType, item.ingredientId)} ${item.quantity}${getModuleIngredientUnit(store.businessType, item.ingredientId)}`)
      .join(" · ");
    costLabel.textContent = `예상 ${money(estimatedTotal)}`;
    const cannotOrder = closed || state.cash <= 0;
    const orderNote = closed
      ? " · 폐업한 뒤에는 주문할 수 없어요."
      : state.cash <= 0
        ? " · 현금이 부족해 주문할 수 없어요."
        : state.cash < estimatedTotal
          ? " · 보유 현금에 맞춰 일부만 주문돼요."
          : "";
    orderText.textContent = `${summary}${orderNote}`;
    orderButton.disabled = cannotOrder;
    orderButton.title = closed ? "폐업한 뒤에는 주문할 수 없어요." : state.cash <= 0 ? "현금이 부족해 주문할 수 없어요." : "";
  } else {
    costLabel.textContent = "발주 불필요";
    orderText.textContent = closed ? "폐업한 뒤에는 주문할 수 없어요." : "지금 발주할 재료가 없어요.";
    orderButton.disabled = true;
    orderButton.title = closed ? "폐업한 뒤에는 주문할 수 없어요." : "지금 발주할 재료가 없어요.";
  }

  const activePreset = getActiveAutoOrderPreset(store);
  $<HTMLDivElement>("#autoPresetButtons").innerHTML = AUTO_ORDER_PRESETS.map(
    (preset) => `
      <button type="button" class="preset-button ${activePreset === preset.id ? "active" : ""}" data-auto-preset="${preset.id}" aria-pressed="${activePreset === preset.id}" title="${escapeHtml(preset.description)}">
        <strong>${escapeHtml(preset.name)}</strong>
        <small>${Math.round(preset.reorderShare * 100)}% / ${Math.round(preset.orderShare * 100)}%</small>
      </button>
    `,
  ).join("");
  const presetHint = $<HTMLElement>("#autoPresetHint");
  const activeDescription = AUTO_ORDER_PRESETS.find((preset) => preset.id === activePreset)?.description;
  presetHint.textContent = activeDescription ?? "기준을 고르면 모든 재료의 발주점과 수량을 한 번에 맞춰요.";
}

function renderTodoPanel(goals: GoalProgress[], store: BusinessState): void {
  const items = getDailyChecklist(store);
  const doneCount = items.filter((item) => item.done).length;
  $<HTMLSpanElement>("#todoBadge").textContent = `${doneCount} / ${items.length} 준비`;
  const guide = $<HTMLDivElement>("#firstGoalGuide");
  const firstGoal = goals[0];
  if (firstGoal && !firstGoal.completed) {
    const ready = doneCount === items.length;
    guide.hidden = false;
    guide.innerHTML = `
      <div class="guide-head"><span class="guide-tag">첫 목표까지</span><strong class="guide-title">${escapeHtml(firstGoal.title)}</strong></div>
      <p class="guide-text">${escapeHtml(firstGoal.description)}${ready ? " 이제 <b>하루 영업 시작</b>만 누르면 돼요." : ""}</p>
    `;
  } else {
    guide.hidden = true;
    guide.innerHTML = "";
  }
  const rows = items
    .map(
      (item) => `
        <article class="todo-item ${item.done ? "done" : "needs-action"}">
          <span class="todo-check" aria-hidden="true">${item.done ? "✓" : ""}</span>
          <div class="todo-copy">
            <strong>${escapeHtml(item.title)}<span class="todo-state">${item.done ? "준비됨" : "확인 필요"}</span></strong>
            <small>${escapeHtml(item.detail)}</small>
          </div>
          <a class="todo-link" href="#${item.targetId}">${escapeHtml(item.actionLabel)}</a>
        </article>
      `,
    )
    .join("");
  const actionRow = `
    <article class="todo-item todo-open">
      <span class="todo-check todo-play" aria-hidden="true">▶</span>
      <div class="todo-copy">
        <strong>하루 영업 시작<span class="todo-state">할 일</span></strong>
        <small>영업을 마치면 결과와 목표 진행이 기록돼요.</small>
      </div>
      <button type="button" class="buy-button todo-open-button" data-todo-open ${state.closedOn !== null ? "disabled" : ""} title="${state.closedOn !== null ? "폐업한 뒤에는 영업할 수 없어요." : ""}">영업 시작</button>
    </article>
  `;
  $<HTMLDivElement>("#todoChecklist").innerHTML = rows + actionRow;
}

function syncExpansionPanels(): void {
  const access = getExpansionAccess(state);
  for (const panelId of expandablePanelIds) {
    const section = $(`#${panelId}Section`);
    const body = $(`#${panelId}Panel`);
    const toggle = document.querySelector<HTMLButtonElement>(`[data-toggle-panel="${panelId}"]`);
    const lockNote = document.querySelector<HTMLParagraphElement>(`#${panelId}LockNote`);
    const status = access[panelId];
    const open = status.unlocked && expandedPanels.has(panelId);
    section.classList.toggle("is-locked", !status.unlocked);
    section.classList.toggle("is-open", open);
    if (lockNote) {
      lockNote.hidden = status.unlocked;
      lockNote.innerHTML = status.unlocked
        ? ""
        : `<span class="lock-icon" aria-hidden="true"></span><span>${escapeHtml(status.requirement)}</span>`;
    }
    if (toggle) {
      toggle.hidden = !status.unlocked;
      toggle.textContent = open ? "접기" : "펼치기";
      toggle.setAttribute("aria-expanded", String(open));
    }
    body.hidden = !open;
  }
}

function runBusinessDayFromUi(): void {
  if (state.closedOn !== null) return;
  state = runBusinessDay(state);
  render();
}

function renderClosure(health: FinancialHealth, tips: RecoveryTip[]): void {
  $<HTMLParagraphElement>("#closureReason").textContent = health.message;
  const latest = state.history[0];
  $("#closureSummary").innerHTML = `
    <div><small>마지막 영업일</small><strong>제 ${state.closedOn ?? state.day}일</strong></div>
    <div><small>최종 현금</small><strong>${money(state.cash)}</strong></div>
    <div><small>본점 누적 매출</small><strong>${money(state.totalRevenue)}</strong></div>
    <div><small>본점 누적 순이익</small><strong>${formatSignedMoney(state.totalNetProfit)}</strong></div>
    <div><small>마지막 하루 순이익</small><strong>${latest ? formatSignedMoney(latest.netProfit) : "-"}</strong></div>
    <div><small>하루 고정비</small><strong>${money(health.dailyFixedCost)}</strong></div>
  `;
  $("#closureRecoveryList").innerHTML = renderRecoveryList(tips);
}

function resetGame(): void {
  const storage = getSaveStorage();
  if (storage) clearSave(storage);
  gameStarted = false;
  selectedBusinessType = "restaurant";
  activeStore = "main";
  expandedPanels.clear();
  openReportDays.clear();
  state = createInitialState();
  $("#startupScreen").classList.remove("hidden");
  $("#closureScreen").classList.add("hidden");
  showSaveStatus("자동 저장", "");
  renderStartup();
  render({ save: false });
  $("#startupTypes").querySelector<HTMLButtonElement>(".startup-type.selected")?.focus();
  updateMenuCostPreview();
}

function render(options: { save?: boolean } = {}): void {
  const module = getIndustryModule(state.businessType);
  if (activeStore === "branch" && !state.secondBranch) activeStore = "main";
  const view = getViewedState();
  const sceneModule = getIndustryModule(view.businessType);
  $("#sceneTitle").textContent = view.businessName;
  $("#businessTypeCaption").textContent = sceneModule.operationName;
  $("#introTitle").textContent = module.introTitle;
  $("#introDescription").textContent = module.introDescription;
  $("#menuHeading").textContent = module.productManagementLabel;
  $("#developLabel").textContent = module.productDevelopLabel;
  $("#ingredientHeading").textContent = module.ingredientSectionLabel;
  $("#competitorLabel").textContent = module.competitorLabel;
  $("#demandLabel").textContent = module.demandLabel;
  $<HTMLInputElement>("#newMenuName").placeholder = `새 ${module.productUnitLabel} 이름`;
  $("#cashValue").textContent = money(state.cash);
  $("#reputationValue").textContent = `${Math.round(state.reputation)} / 100`;
  const grade = getStoreGrade(state);
  const nextGrade = getNextStoreGrade(state);
  $("#storeGradeBadge").textContent = `${grade.level}등급 · ${grade.name}`;
  $("#brandReputation").textContent = `${Math.round(state.reputation)} / 100`;
  $("#brandReviewCount").textContent = `${state.brandReviewCount}개`;
  $("#brandAverageRating").textContent =
    state.brandReviewCount > 0 ? `${getBrandAverageRating(state).toFixed(1)} / 5` : "아직 없음";
  $("#gradeNextText").textContent = nextGrade
    ? `${nextGrade.name}까지 평판 ${Math.max(0, nextGrade.minReputation - state.reputation).toFixed(1)} 남음 · 혜택 ${module.customerLabel} +${Math.round(nextGrade.demandBonus * 100)}%, 평점 +${nextGrade.reviewBonus.toFixed(1)}`
    : "최고 등급이에요. 평판을 유지해 보세요.";
  const rangeStart = grade.minReputation;
  const rangeEnd = nextGrade ? nextGrade.minReputation : 100;
  const progress = rangeEnd > rangeStart ? ((state.reputation - rangeStart) / (rangeEnd - rangeStart)) * 100 : 100;
  $("#gradeProgressBar").style.width = `${Math.max(0, Math.min(100, progress))}%`;
  $("#gradeList").innerHTML = renderGrades();
  $("#branchBadge").textContent = state.secondBranch
    ? `${getDistrict(state.secondBranch).name} · 영업 중`
    : "미개설";
  $("#branchPanel").innerHTML = renderBranchPanel();
  $("#hqBadge").textContent = state.headquarters.established ? getLogisticsLevel(state).name : "미설립";
  $("#hqPanel").innerHTML = renderHqPanel();
  $("#franchiseBadge").textContent = state.franchise.established
    ? `가맹점 ${state.franchise.franchisees.length}곳`
    : "미설립";
  $("#franchisePanel").innerHTML = renderFranchisePanel();
  $("#acquisitionBadge").textContent = state.acquisition.subsidiaries.length
    ? `자회사 ${state.acquisition.subsidiaries.length}곳`
    : "자회사 없음";
  $("#acquisitionPanel").innerHTML = renderAcquisitionPanel();
  $("#financeBadge").textContent = state.finance.loan
    ? `대출 ${money(state.finance.loan.principal)}`
    : "대출 없음";
  $("#financePanel").innerHTML = renderFinancePanel();
  const enteredMarkets = state.marketExpansion.regions.filter((item) => item.entered).length;
  $("#regionBadge").textContent = enteredMarkets ? `진출 ${enteredMarkets}개 시장` : "진출 없음";
  $("#regionPanel").innerHTML = renderRegionPanel();
  syncExpansionPanels();
  $("#dayValue").textContent = `제 ${state.day}일`;
  $("#sceneDay").textContent = String(state.day);
  renderStoreTabs();
  renderQuickControls(view);
  const staffSummary = getStaffSummary(view);
  $("#staffValue").textContent = `${view.employees.length}명 · 인건비 ${money(staffSummary.totalDailyWage)}`;
  $("#staffList").innerHTML = renderStaff(view);
  const serviceRole = getStaffRoleName(view.businessType, "service");
  const kitchenRole = getStaffRoleName(view.businessType, "kitchen");
  $("#staffSummary").textContent = `총 ${staffSummary.headcount}명 · 하루 인건비 ${money(staffSummary.totalDailyWage)} · 평균 숙련도 ${staffSummary.averageSkill.toFixed(1)} · 평균 만족도 ${staffSummary.averageSatisfaction.toFixed(1)} (${serviceRole} ${staffSummary.serviceCount}명 · ${kitchenRole} ${staffSummary.kitchenCount}명)`;
  $("#staffHint").textContent = `${serviceRole} 직원은 ${module.customerLabel} 응대, ${kitchenRole} 직원은 ${module.prepLabel} 처리량을 늘려요.`;
  $<HTMLButtonElement>("#hireService").textContent = `${serviceRole} 직원 채용 · ${money(getStaffRole("service").hiringCost)}`;
  $<HTMLButtonElement>("#hireKitchen").textContent = `${kitchenRole} 직원 채용 · ${money(getStaffRole("kitchen").hiringCost)}`;
  // 비활성 사유는 title 툴팁뿐 아니라 aria-describedby와 화면 텍스트로도 보여 줘요.
  const staffFull = view.employees.length >= STAFF_POLICY.maxStaff;
  const staffLimitReason = staffFull ? `직원은 최대 ${STAFF_POLICY.maxStaff}명까지 고용할 수 있어요.` : "";
  $<HTMLButtonElement>("#hireService").disabled = staffFull;
  $<HTMLButtonElement>("#hireService").title = staffLimitReason;
  $<HTMLButtonElement>("#hireKitchen").disabled = staffFull;
  $<HTMLButtonElement>("#hireKitchen").title = staffLimitReason;
  const autoActive = isAutoManageActive(view);
  const autoLockReason = autoActive ? "자동 운영 중에는 매니저가 대신 처리해요." : "";
  const discountInput = $<HTMLInputElement>("#discountExpiring");
  discountInput.checked = view.discountExpiring || autoActive;
  discountInput.disabled = autoActive;
  discountInput.title = autoLockReason;
  const discountLabel = discountInput.closest("label");
  discountLabel?.classList.toggle("is-disabled", autoActive);
  discountLabel?.setAttribute("title", autoLockReason);
  const emergencyInput = $<HTMLInputElement>("#emergencyMenuAdjust");
  emergencyInput.checked = view.emergencyMenuAdjust || autoActive;
  emergencyInput.disabled = autoActive;
  emergencyInput.title = autoLockReason;
  const emergencyLabel = emergencyInput.closest("label");
  emergencyLabel?.classList.toggle("is-disabled", autoActive);
  emergencyLabel?.setAttribute("title", autoLockReason);
  $("#managerValue").textContent = view.manager
    ? `${view.manager.name} · ${autoActive ? "자동 운영 중" : "자동 운영 꺼짐"}`
    : "미고용";
  $("#managerPanel").innerHTML = renderManager(view);
  $("#competitorValue").textContent = `${money(view.competitorPrice)} / ${module.competitorUnit}`;
  $("#economyValue").textContent = `${Math.round(view.economyIndex * 100)}%`;
  $("#demandValue").textContent = `약 ${estimateCustomerDemand(view)}${module.customerUnit}`;
  $("#hygieneValue").textContent = `${view.hygiene.toFixed(1)} / 100`;
  $("#serviceValue").textContent = `${getServiceScore(view)} / 100`;
  $("#waitValue").textContent = `약 ${estimateWaitMinutes(view)}분`;
  $("#hygieneControlValue").textContent = `${view.hygiene.toFixed(1)} / 100`;
  const cleanButton = $<HTMLButtonElement>("#cleanStore");
  const cleanReason = $<HTMLElement>("#cleanStoreReason");
  const cleanReasonText = view.hygiene >= 100 ? "매장이 이미 깨끗해요." : "";
  cleanButton.disabled = view.hygiene >= 100;
  cleanButton.title = cleanReasonText;
  cleanReason.textContent = cleanReasonText;
  cleanReason.hidden = !cleanReasonText;
  cleanButton.setAttribute("aria-describedby", "cleanStoreReason");
  const district = getDistrict(view);
  $("#districtName").textContent = district.name;
  $("#districtDescription").textContent = district.description;
  $("#districtTraffic").textContent = `${district.footTraffic.toFixed(2)}×`;
  $("#districtSpending").textContent = `${district.spendingPower.toFixed(2)}×`;
  $("#districtCompetition").textContent = `${district.competition.toFixed(2)}×`;
  $("#districtRent").textContent = `${money(district.dailyRent)} / 일`;
  $("#districtList").innerHTML = renderDistricts(view);
  $("#menuCount").textContent = `${view.menus.length}개 ${module.productUnitLabel}`;
  for (const label of document.querySelectorAll<HTMLLabelElement>(".recipe-pick")) {
    const input = label.querySelector<HTMLInputElement>("[data-recipe-ingredient]");
    const ingredientId = input?.dataset.recipeIngredient as IngredientId | undefined;
    if (!input || !ingredientId) continue;
    const ingredientName = getModuleIngredientName(view.businessType, ingredientId);
    const text = label.querySelector("span");
    if (text) text.textContent = ingredientName;
    input.setAttribute("aria-label", `${ingredientName} 수량`);
  }
  $("#menuList").innerHTML = renderMenus(view);
  $("#ingredientList").innerHTML = renderIngredients(view);
  $("#supplierList").innerHTML = renderSuppliers(view);
  $("#supplierOrderList").innerHTML = renderSupplierOrders(view);
  $("#reportList").innerHTML = state.history.length
    ? state.history.slice(0, 7).map(renderReport).join("")
    : `<p class="empty-state">${EMPTY_REPORT_TEXT}</p>`;
  const health = getFinancialHealth(state);
  const recoveryTips = getRecoveryAdvice(state);
  const goalProgress = getGoalProgress(state);
  renderTodoPanel(goalProgress, view);
  const completedGoalCount = goalProgress.filter((goal) => goal.completed).length;
  const statusPill = $<HTMLSpanElement>("#businessStatus");
  statusPill.textContent = health.label;
  statusPill.className = `status-pill risk-${health.level}`;
  $("#actionDay").textContent = String(state.day);
  $("#actionCash").textContent = money(state.cash);
  $<HTMLSpanElement>("#actionStatus").textContent = health.label;
  $<HTMLSpanElement>("#actionStatus").className = `status-pill action-status risk-${health.level}`;
  const runDisabledReason = state.closedOn !== null ? "폐업한 뒤에는 영업할 수 없어요." : "";
  const runDayButton = $<HTMLButtonElement>("#runDayAction");
  runDayButton.disabled = state.closedOn !== null;
  runDayButton.title = runDisabledReason;
  const openBusinessButton = $<HTMLButtonElement>("#openBusiness");
  openBusinessButton.disabled = state.closedOn !== null;
  openBusinessButton.title = runDisabledReason;
  $("#goalBadge").textContent =
    completedGoalCount === goalProgress.length
      ? "모두 달성"
      : `${completedGoalCount} / ${goalProgress.length} 단계`;
  $("#goalPanelBody").innerHTML = renderGoalPanel(goalProgress);
  const riskBadge = $<HTMLSpanElement>("#riskBadge");
  riskBadge.textContent = health.label;
  riskBadge.className = `grade-badge risk-badge risk-${health.level}`;
  $("#riskPanelBody").innerHTML = renderRiskPanel(health, recoveryTips);
  const closed = state.closedOn !== null;
  const closureScreen = $("#closureScreen");
  const wasClosed = !closureScreen.classList.contains("hidden");
  closureScreen.classList.toggle("hidden", !closed);
  if (closed) {
    renderClosure(health, recoveryTips);
    if (!wasClosed) $("#restartAfterClosure").focus();
  }
  const seat = getSeatUpgrade(view);
  const kitchen = getKitchenEquipment(view);
  const interior = getInteriorUpgrade(view);
  $("#facilityValue").textContent = `${module.seatLabel} ${seat.level} · ${module.kitchenLabel} ${kitchen.level} · ${module.interiorLabel} ${interior.level}`;
  $("#facilityHint").textContent = `${withJosa(module.seatLabel, "은", "는")} ${module.customerLabel} 한도, ${withJosa(module.kitchenLabel, "은", "는")} 처리 시간, ${withJosa(module.interiorLabel, "은", "는")} 수요·평점을 높여요.`;
  $("#facilityList").innerHTML = renderFacilities(view);
  const sceneModel = buildStoreSceneModel(view, {
    storeLabel: activeStore === "branch" ? "2호점" : "본점",
    health,
  });
  storeScene?.update(sceneModel);
  const sceneElement = $("#storeScene");
  sceneElement.setAttribute("aria-label", sceneModel.ariaLabel);
  sceneElement.dataset.businessType = sceneModel.businessType;
  sceneElement.dataset.status = sceneModel.status;
  sceneElement.dataset.seatLevel = String(sceneModel.facilities.seatLevel);
  sceneElement.dataset.kitchenLevel = String(sceneModel.facilities.kitchenLevel);
  sceneElement.dataset.interiorLevel = String(sceneModel.facilities.interiorLevel);
  sceneElement.dataset.staffCount = String(sceneModel.staff.serviceCount + sceneModel.staff.kitchenCount);
  sceneElement.dataset.manager = String(sceneModel.staff.manager);
  const statusBadge = $("#sceneStatusBadge");
  statusBadge.textContent = sceneModel.statusLabel;
  statusBadge.className = `scene-status scene-status-${sceneModel.status}`;
  $("#sceneStoreBadge").textContent = sceneModel.storeLabel;
  $("#sceneSummary").textContent = sceneModel.summaryText;
  if (gameStarted && options.save !== false) persistState();
}

function getSaveStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readSavedGame(): SaveLoadResult {
  const storage = getSaveStorage();
  if (!storage) {
    return { ok: false, reason: "unreadable", message: "브라우저 저장소를 사용할 수 없어요." };
  }
  return loadSave(storage);
}

function formatSaveTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

function showSaveStatus(label: string, detail: string, isError = false): void {
  const status = $<HTMLSpanElement>("#saveStatus");
  status.classList.toggle("error", isError);
  if (isError) {
    status.textContent = label;
    status.title = detail;
    return;
  }
  const time = formatSaveTime(detail);
  status.textContent = time ? `${label} · ${time}` : label;
  status.title = "이 브라우저에 자동 저장돼요.";
}

function persistState(): void {
  const storage = getSaveStorage();
  if (!storage) {
    showSaveStatus("저장 사용 불가", "브라우저 저장소를 사용할 수 없어요.", true);
    return;
  }
  const result = writeSave(storage, state);
  if (result.ok) showSaveStatus("자동 저장됨", result.savedAt);
  else showSaveStatus("저장 실패", result.message, true);
}

let actionMessageTimer: number | undefined;

function showMessage(message: string): void {
  const notice = $<HTMLParagraphElement>("#actionNotice");
  if (actionMessageTimer !== undefined) window.clearTimeout(actionMessageTimer);
  notice.textContent = message;
  notice.classList.add("visible");
  actionMessageTimer = window.setTimeout(() => {
    notice.classList.remove("visible");
    notice.textContent = "";
    actionMessageTimer = undefined;
  }, 3_200);
}

function askConfirmation(copy: ConfirmationCopy): Promise<boolean> {
  const dialog = $<HTMLDialogElement>("#confirmDialog");
  const title = $<HTMLHeadingElement>("#confirmTitle");
  const message = $<HTMLParagraphElement>("#confirmMessage");
  const confirmButton = $<HTMLButtonElement>("#confirmConfirm");
  const cancelButton = $<HTMLButtonElement>("#confirmCancel");
  if (dialog.open) dialog.close("cancel");
  title.textContent = copy.title;
  message.textContent = copy.message;
  confirmButton.textContent = copy.confirmLabel;
  cancelButton.textContent = copy.cancelLabel;
  return new Promise<boolean>((resolve) => {
    const onClose = (): void => {
      dialog.removeEventListener("close", onClose);
      resolve(dialog.returnValue === "confirm");
    };
    dialog.addEventListener("close", onClose);
    dialog.returnValue = "cancel";
    dialog.showModal();
    cancelButton.focus();
  });
}

const confirmDialog = $<HTMLDialogElement>("#confirmDialog");
confirmDialog.addEventListener("click", (event) => {
  if (event.target === confirmDialog) confirmDialog.close("cancel");
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const startup = $("#startupScreen");
  const closure = $("#closureScreen");
  const modal = !startup.classList.contains("hidden")
    ? startup
    : !closure.classList.contains("hidden")
      ? closure
      : null;
  if (!modal) return;

  const focusable = [...modal.querySelectorAll<HTMLElement>(
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
  )].filter((element) => element.getClientRects().length > 0);
  if (focusable.length === 0) {
    event.preventDefault();
    modal.tabIndex = -1;
    modal.focus();
    return;
  }

  const activeIndex = focusable.indexOf(document.activeElement as HTMLElement);
  const target = getModalTabTarget(activeIndex, focusable.length, event.shiftKey);
  if (!target) return;
  event.preventDefault();
  focusable[target === "first" ? 0 : focusable.length - 1]?.focus();
});

let menuNoticeTimer: number | undefined;

function showMenuNotice(message: string, isError = false): void {
  const notice = $<HTMLParagraphElement>("#menuNotice");
  notice.textContent = message;
  notice.classList.toggle("error", isError);
  if (menuNoticeTimer !== undefined) window.clearTimeout(menuNoticeTimer);
  menuNoticeTimer = window.setTimeout(() => {
    notice.textContent = "";
    notice.classList.remove("error");
  }, 2_600);
}

function readRecipeDraft(): RecipeRequirement[] {
  return [...document.querySelectorAll<HTMLInputElement>("[data-recipe-ingredient]")]
    .map((input) => ({
      ingredientId: input.dataset.recipeIngredient as IngredientId,
      quantity: Number(input.value),
    }))
    .filter((part) => Number.isFinite(part.quantity) && part.quantity > 0);
}

function updateMenuCostPreview(): void {
  const recipe = readRecipeDraft();
  const cost = recipe.reduce(
    (total, part) =>
      total + (INGREDIENTS.find((item) => item.id === part.ingredientId)?.unitCost ?? 0) * part.quantity,
    0,
  );
  const label = document.querySelector("#newMenuCost");
  if (label) label.textContent = `예상 원가 ${money(cost)} · ${getIndustryModule(state.businessType).prepLabel} ${calculateCookMinutes(recipe)}분`;
}

$("#reportList").addEventListener(
  "toggle",
  (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.dataset.reportDetails) return;
    const day = Number(details.dataset.reportDetails);
    if (!Number.isFinite(day)) return;
    if (details.open) openReportDays.add(day);
    else openReportDays.delete(day);
  },
  true,
);

$("#menuList").addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const removeButton = target.closest<HTMLButtonElement>("[data-remove-menu]");
  if (removeButton) {
    const menuId = removeButton.dataset.removeMenu;
    if (!menuId) return;
    const menus = getViewedState().menus;
    const menu = menus.find((item) => item.id === menuId);
    if (!menu) return;
    if (menus.length > 1 && !(await askConfirmation(getMenuRemovalConfirmation(menu.name)))) return;
    const result = mutateActiveStore((store) => removeMenu(store, menuId));
    showMessage(result.removed ? "메뉴를 삭제했어요." : result.reason ?? "메뉴를 삭제할 수 없어요.");
    render();
    return;
  }
  const button = target.closest<HTMLButtonElement>("[data-menu-price]");
  if (!button) return;
  const menuId = button.dataset.menuPrice;
  const delta = Number(button.dataset.delta);
  if (!menuId || !Number.isFinite(delta)) return;
  const menu = getViewedState().menus.find((item) => item.id === menuId);
  if (!menu) return;
  updateActiveStore((store) => setMenuPrice(store, menuId, menu.price + delta));
  render();
});

$("#developMenu").addEventListener("click", () => {
  const nameInput = $<HTMLInputElement>("#newMenuName");
  const priceInput = $<HTMLInputElement>("#newMenuPrice");
  const result = mutateActiveStore((store) =>
    developMenu(store, {
      name: nameInput.value,
      price: Number(priceInput.value) / 1_000,
      recipe: readRecipeDraft(),
    }),
  );
  if (!result.menu) {
    showMenuNotice(result.reason ?? "메뉴를 개발할 수 없어요.", true);
    return;
  }
  nameInput.value = "";
  document.querySelectorAll<HTMLInputElement>("[data-recipe-ingredient]").forEach((input) => {
    input.value = "0";
  });
  updateMenuCostPreview();
  showMenuNotice(`새 메뉴 "${result.menu.name}" 개발 완료`);
  render();
});

$("#newMenuRecipe").addEventListener("input", updateMenuCostPreview);

$("#ingredientList").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-buy-ingredient]");
  if (!button) return;
  const ingredientId = button.dataset.buyIngredient as IngredientId | undefined;
  if (!ingredientId) return;
  const result = mutateActiveStore((store) => buyIngredient(store, ingredientId));
  showMessage(result.purchased ? `${result.purchased}${getModuleIngredientUnit(state.businessType, ingredientId)} 구매했어요.` : "구매할 수 없어요.");
  render();
});

$("#ingredientList").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-order-ingredient]");
  if (!button) return;
  const ingredientId = button.dataset.orderIngredient as IngredientId | undefined;
  if (!ingredientId) return;
  const result = mutateActiveStore((store) => placeSupplierOrder(store, ingredientId, 20));
  if (result.order) {
    const supplier = SUPPLIERS.find((item) => item.id === result.order!.supplierId);
    const delayText = result.order.delayDays > 0 ? ` (${result.order.delayDays}일 지연 예상)` : "";
    showMessage((supplier ? getModuleSupplierName(state.businessType, supplier.id) : "공급업체") + "에 주문했어요 · " + result.order.arrivesOn + "일차 도착" + delayText);
  } else {
    showMessage(result.reason ?? "주문할 수 없어요.");
  }
  render();
});
$("#discountExpiring").addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  updateActiveStore((store) => setExpiryResponse(store, { discountExpiring: target.checked }));
  render();
});

$("#emergencyMenuAdjust").addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  updateActiveStore((store) => setExpiryResponse(store, { emergencyMenuAdjust: target.checked }));
  render();
});

$("#ingredientList").addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const ingredientId = target.dataset.autoToggle as IngredientId | undefined;
  if (!ingredientId) return;
  updateActiveStore((store) => setAutoOrderRule(store, ingredientId, { enabled: target.checked }));
  render();
});

$("#ingredientList").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-auto-point]");
  if (!button) return;
  const ingredientId = button.dataset.autoPoint as IngredientId | undefined;
  const delta = Number(button.dataset.autoDelta);
  if (!ingredientId || !Number.isFinite(delta)) return;
  const rule = getViewedState().autoOrderRules.find((item) => item.ingredientId === ingredientId);
  if (!rule) return;
  updateActiveStore((store) => setAutoOrderRule(store, ingredientId, { reorderPoint: rule.reorderPoint + delta }));
  render();
});

$("#facilityList").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-upgrade-facility]");
  if (!button) return;
  const facility = button.dataset.upgradeFacility;
  const result = mutateActiveStore((store) =>
    facility === "seat"
      ? upgradeSeats(store)
      : facility === "interior"
        ? upgradeInterior(store)
        : upgradeKitchen(store),
  );
  if (!result.upgraded) showMessage(result.reason ?? "시설을 개선할 수 없어요.");
  render();
});

$("#districtList").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-move-district]");
  if (!button) return;
  const districtId = button.dataset.moveDistrict as DistrictId | undefined;
  if (!districtId) return;
  const result = mutateActiveStore((store) => moveDistrict(store, districtId));
  if (!result.moved) showMessage(result.reason ?? "상권을 옮길 수 없어요.");
  render();
});

$("#financePanel").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.closest("[data-take-loan]")) {
    const input = document.querySelector<HTMLInputElement>("#loanAmount");
    const amount = Number(input?.value ?? 0) / 1_000;
    const result = takeLoan(state, amount);
    state = result.state;
    if (!result.taken) showMessage(result.reason ?? "대출을 받을 수 없어요.");
    render();
    return;
  }
  if (target.closest("[data-repay-loan]")) {
    const input = document.querySelector<HTMLInputElement>("#repayAmount");
    const amount = Number(input?.value ?? 0) / 1_000;
    const result = repayLoan(state, amount);
    state = result.state;
    if (result.repaid <= 0) showMessage(result.reason ?? "대출을 상환할 수 없어요.");
    render();
  }
});

$("#financePanel").addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.matches("[data-toggle-auto-repay]")) return;
  const result = setAutoRepay(state, target.checked);
  state = result.state;
  if (!result.updated) showMessage(result.reason ?? "자동 상환 설정을 바꿀 수 없어요.");
  render();
});

$("#acquisitionPanel").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-acquire-company]");
  if (!button) return;
  const companyId = button.dataset.acquireCompany;
  if (!companyId) return;
  const result = acquireCompany(state, companyId);
  state = result.state;
  if (!result.acquired) {
    showMessage(result.reason ?? "기업을 인수할 수 없어요.");
  } else {
    showMessage(
      `${result.subsidiary?.name ?? "기업"} 인수했어요 · ${money(result.subsidiary?.purchasePrice ?? 0)}`,
    );
  }
  render();
});

$("#regionPanel").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-enter-region]");
  if (!button) return;
  const regionId = button.dataset.enterRegion as RegionId | undefined;
  if (!regionId) return;
  const result = enterRegionMarket(state, regionId);
  state = result.state;
  if (!result.entered) {
    showMessage(result.reason ?? "시장에 진출할 수 없어요.");
  } else {
    const region = MARKET_REGIONS.find((item) => item.id === regionId);
    showMessage(
      `${region?.name ?? "시장"}에 진출했어요 · ${money(region?.entryCost ?? 0)}`,
    );
  }
  render();
});

$("#franchisePanel").addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.closest("[data-establish-franchise]")) {
    const result = establishFranchise(state);
    state = result.state;
    if (!result.established) showMessage(result.reason ?? "프랜차이즈를 설립할 수 없어요.");
    render();
    return;
  }
  const royaltyButton = target.closest<HTMLButtonElement>("[data-royalty-delta]");
  if (royaltyButton) {
    const delta = Number(royaltyButton.dataset.royaltyDelta);
    if (!Number.isFinite(delta)) return;
    const result = setRoyaltyRate(state, state.franchise.royaltyRate + delta);
    state = result.state;
    if (!result.updated) showMessage(result.reason ?? "로열티 비율을 바꿀 수 없어요.");
    render();
    return;
  }
  if (target.closest("[data-recruit-franchisee]")) {
    const select = document.querySelector<HTMLSelectElement>("#franchiseDistrict");
    const districtId = (select?.value ?? STARTING_DISTRICT_ID) as DistrictId;
    const result = recruitFranchisee(state, districtId);
    state = result.state;
    if (!result.recruited) showMessage(result.reason ?? "가맹점을 모집할 수 없어요.");
    render();
    return;
  }
  const terminateButton = target.closest<HTMLButtonElement>("[data-terminate-franchisee]");
  if (terminateButton) {
    const franchiseeId = terminateButton.dataset.terminateFranchisee;
    if (!franchiseeId) return;
    const franchisee = state.franchise.franchisees.find((item) => item.id === franchiseeId);
    if (franchisee && !(await askConfirmation(getFranchiseTerminationConfirmation(franchisee.name)))) return;
    const result = terminateFranchisee(state, franchiseeId);
    state = result.state;
    showMessage(
      result.terminated
        ? `${franchisee?.name ?? "가맹점"} 계약을 해지했어요.`
        : result.reason ?? "가맹점 계약을 해지할 수 없어요.",
    );
    render();
  }
});

$("#hqPanel").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.closest("[data-establish-hq]")) {
    const result = establishHeadquarters(state);
    state = result.state;
    if (!result.established) showMessage(result.reason ?? "본사를 설립할 수 없어요.");
    render();
    return;
  }
  if (target.closest("[data-upgrade-logistics]")) {
    const result = upgradeLogistics(state);
    state = result.state;
    if (!result.upgraded) showMessage(result.reason ?? "물류 시설에 투자할 수 없어요.");
    render();
  }
});

$("#branchPanel").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.closest("[data-open-branch]")) return;
  const select = document.querySelector<HTMLSelectElement>("#branchDistrict");
  const districtId = (select?.value ?? STARTING_DISTRICT_ID) as DistrictId;
  const result = openSecondBranch(state, districtId);
  state = result.state;
  if (!result.opened) showMessage(result.reason ?? "2호점을 개설할 수 없어요.");
  render();
});

$("#managerPanel").addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.closest("[data-hire-manager]")) {
    const result = mutateActiveStore((store) => hireManager(store));
    showMessage(result.hired ? `${MANAGER_POLICY.name} 매니저를 고용했어요.` : result.reason ?? "매니저를 고용할 수 없어요.");
    render();
    return;
  }
  if (target.closest("[data-dismiss-manager]")) {
    const manager = getViewedState().manager;
    if (!manager) {
      showMessage("고용된 매니저가 없어요.");
      return;
    }
    if (!(await askConfirmation(getManagerDismissalConfirmation(manager.name)))) return;
    const result = mutateActiveStore((store) => dismissManager(store));
    showMessage(result.dismissed ? "매니저를 해고했어요." : result.reason ?? "매니저를 해고할 수 없어요.");
    render();
  }
});

$("#managerPanel").addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.matches("[data-toggle-auto-manage]")) return;
  const result = mutateActiveStore((store) => setAutoManage(store, target.checked));
  showMessage(
    result.updated
      ? target.checked
        ? "매장 자동 운영을 켰어요."
        : "매장 자동 운영을 껐어요."
      : result.reason ?? "자동 운영을 바꿀 수 없어요.",
  );
  render();
});

$("#cleanStore").addEventListener("click", () => {
  const result = mutateActiveStore((store) => cleanStore(store));
  showMessage(result.cleaned ? "매장을 청소했어요." : result.reason ?? "청소할 수 없어요.");
  render();
});

$("#staffList").addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const wageButton = target.closest<HTMLButtonElement>("[data-staff-wage]");
  if (wageButton) {
    const employeeId = wageButton.dataset.staffWage;
    const delta = Number(wageButton.dataset.delta);
    const employee = getViewedState().employees.find((item) => item.id === employeeId);
    if (!employeeId || !Number.isFinite(delta) || !employee) return;
    updateActiveStore((store) => setEmployeeWage(store, employeeId, employee.dailyWage + delta));
    render();
    return;
  }
  const trainButton = target.closest<HTMLButtonElement>("[data-train-staff]");
  if (trainButton) {
    const employeeId = trainButton.dataset.trainStaff;
    if (!employeeId) return;
    const employee = getViewedState().employees.find((item) => item.id === employeeId);
    const result = mutateActiveStore((store) => trainEmployee(store, employeeId));
    showMessage(result.trained ? `${employee?.name ?? "직원"} 교육을 마쳤어요.` : result.reason ?? "교육할 수 없어요.");
    render();
    return;
  }
  const dismissButton = target.closest<HTMLButtonElement>("[data-dismiss-staff]");
  if (dismissButton) {
    const employeeId = dismissButton.dataset.dismissStaff;
    if (!employeeId) return;
    const employee = getViewedState().employees.find((item) => item.id === employeeId);
    if (!employee) return;
    if (!(await askConfirmation(getStaffDismissalConfirmation(employee.name, money(employee.dailyWage))))) return;
    const result = mutateActiveStore((store) => dismissEmployee(store, employeeId));
    showMessage(result.dismissed ? `${employee.name}님을 해고했어요.` : result.reason ?? "해고할 수 없어요.");
    render();
  }
});

$("#hireService").addEventListener("click", () => {
  const result = mutateActiveStore((store) => hireEmployee(store, "service"));
  showMessage(result.employee ? `${result.employee.name}님을 채용했어요.` : result.reason ?? "채용할 수 없어요.");
  render();
});

$("#hireKitchen").addEventListener("click", () => {
  const result = mutateActiveStore((store) => hireEmployee(store, "kitchen"));
  showMessage(result.employee ? `${result.employee.name}님을 채용했어요.` : result.reason ?? "채용할 수 없어요.");
  render();
});

$("#storeTabs").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-store-tab]");
  if (!button || button.disabled) return;
  const tab: StoreTab = button.dataset.storeTab === "branch" ? "branch" : "main";
  if (tab === "branch" && !state.secondBranch) return;
  activeStore = tab;
  render();
});

$("#repeatYesterday").addEventListener("click", () => {
  const result = mutateActiveStore((store) => restoreYesterdaySettings(store));
  if (!result.restored) showMessage(result.reason ?? "어제 설정을 불러올 수 없어요.");
  else showMessage(result.changed ? "어제 설정을 그대로 적용했어요." : "이미 어제 설정과 같아요.");
  render();
});

$("#orderRecommended").addEventListener("click", () => {
  const result = mutateActiveStore((store) => placeRecommendedOrders(store));
  if (result.orders.length) {
    const skippedText = result.skipped.length ? " · 일부는 현금 부족으로 제외했어요" : "";
    showMessage(`${result.orders.length}종 ${money(result.totalCost)} 추천 발주했어요${skippedText}`);
  } else {
    showMessage(result.reason ?? "추천 발주를 넣지 못했어요.");
  }
  render();
});

$("#autoPresetButtons").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-auto-preset]");
  const presetId = button?.dataset.autoPreset as AutoOrderPresetId | undefined;
  if (!presetId) return;
  const preset = AUTO_ORDER_PRESETS.find((item) => item.id === presetId);
  const result = mutateActiveStore((store) => applyAutoOrderPreset(store, presetId));
  showMessage(result.applied ? `${preset?.name ?? "자동 발주"} 기준을 적용했어요.` : result.reason ?? "기준을 적용할 수 없어요.");
  render();
});

$("#openBusiness").addEventListener("click", runBusinessDayFromUi);
$("#runDayAction").addEventListener("click", runBusinessDayFromUi);

$("#todoChecklist").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.closest("[data-todo-open]")) return;
  runBusinessDayFromUi();
});

document.querySelectorAll<HTMLButtonElement>("[data-toggle-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    const panelId = button.dataset.togglePanel as ExpansionFeatureId | undefined;
    if (!panelId || !expandablePanelIds.includes(panelId)) return;
    if (expandedPanels.has(panelId)) expandedPanels.delete(panelId);
    else expandedPanels.add(panelId);
    syncExpansionPanels();
  });
});

const businessSeals: Record<BusinessTypeId, string> = {
  restaurant: "식",
  cafe: "카",
  convenience: "편",
  mart: "마",
  hotel: "호",
  factory: "공",
};

function renderStartup(): void {
  const types = $<HTMLDivElement>("#startupTypes");
  types.innerHTML = BUSINESS_TYPES.map((type) => {
    const selected = type.id === selectedBusinessType;
    return `
      <button type="button" class="startup-type${selected ? " selected" : ""}" data-startup-type="${type.id}">
        <span class="startup-seal" aria-hidden="true">${businessSeals[type.id] ?? escapeHtml(type.name.slice(0, 1))}</span>
        <span class="startup-type-body">
          <span class="startup-type-top"><strong>${escapeHtml(type.name)}</strong>${type.playable ? '<span class="startup-ready">선택 가능</span>' : '<span class="startup-soon">준비 중</span>'}</span>
          <small>${escapeHtml(type.tagline)}</small>
        </span>
      </button>
    `;
  }).join("");
  const type = getBusinessType(selectedBusinessType);
  const district = DISTRICTS.find((item) => item.id === type.startingDistrictId);
  const operation = getIndustryModule(type.id);
  $("#startupDetail").innerHTML = `
    <h3>${escapeHtml(operation.operationName)}</h3>
    <p class="hint">${escapeHtml(type.description)}</p>
    <div class="startup-stats">
      <div><small>시작 자금</small><strong>${money(type.startingCash)}</strong></div>
      <div><small>첫 상권</small><strong>${escapeHtml(district?.name ?? type.startingDistrictId)}</strong></div>
      <div><small>시작 평판</small><strong>${type.startingReputation} / 100</strong></div>
    </div>
    <small class="hint">${escapeHtml(type.highlights.join(" · "))}</small>
  `;
  const startButton = $<HTMLButtonElement>("#startBusiness");
  startButton.disabled = !type.playable;
  startButton.title = type.playable ? "" : "이 업종은 아직 준비 중이에요.";
  startButton.textContent = type.playable ? `${type.name} 창업 시작` : `${type.name} · 준비 중`;
  $("#startupNotice").textContent = type.playable
    ? "선택한 업종으로 바로 창업할 수 있어요."
    : "이 업종은 아직 준비 중이에요.";
}

$("#startupTypes").addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>("[data-startup-type]");
  const nextType = button?.dataset.startupType as BusinessTypeId | undefined;
  if (!nextType) return;
  selectedBusinessType = nextType;
  renderStartup();
});

$("#startBusiness").addEventListener("click", () => {
  const result = startBusiness(selectedBusinessType);
  if (!result.state) {
    $("#startupNotice").textContent = result.reason ?? "창업할 수 없어요.";
    return;
  }
  state = result.state;
  gameStarted = true;
  activeStore = "main";
  $("#startupScreen").classList.add("hidden");
  render();
  const introTitle = $("#introTitle");
  introTitle.tabIndex = -1;
  introTitle.focus();
});

$("#newGame").addEventListener("click", async () => {
  if (await askConfirmation(getNewGameConfirmation())) resetGame();
});

$("#restartAfterClosure").addEventListener("click", resetGame);

const stickyNav = document.querySelector<HTMLElement>(".section-nav");
const screenElements = [...document.querySelectorAll<HTMLElement>(".screen")];
const screenTabs = [...document.querySelectorAll<HTMLAnchorElement>("[data-screen-tab]")];
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function updateShellOffset(): void {
  if (!stickyNav) return;
  document.documentElement.style.setProperty("--shell-offset", `${stickyNav.offsetHeight + 16}px`);
}

function showScreen(screenId: ScreenId): void {
  if (!screenElements.some((screen) => screen.dataset.screen === screenId)) return;
  for (const screen of screenElements) {
    screen.hidden = screen.dataset.screen !== screenId;
  }
  for (const tab of screenTabs) {
    const active = tab.dataset.screenTab === screenId;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
}

function revealHashTarget(rawId: string): void {
  const id = rawId.replace(/^#/, "");
  const target = id ? document.getElementById(id) : null;
  const screenId =
    getScreenForTargetId(id) ??
    (target?.closest<HTMLElement>("[data-screen]")?.dataset.screen as ScreenId | undefined);
  if (screenId) showScreen(screenId);
  if (!target) return;
  window.requestAnimationFrame(() => {
    if (target.classList.contains("screen")) window.scrollTo({ top: 0, behavior: "instant" });
    else target.scrollIntoView({ behavior: reducedMotionQuery.matches ? "auto" : "smooth", block: "start" });
  });
  if (id) window.history.replaceState(null, "", `#${id}`);
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  const href = link.getAttribute("href") ?? "";
  if (href === "#") return;
  const id = href.slice(1);
  if (!document.getElementById(id)) return;
  event.preventDefault();
  revealHashTarget(id);
});

function applyInitialLocation(): void {
  const rawId = window.location.hash.replace(/^#/, "");
  showScreen(resolveInitialScreen(window.location.hash));
  if (!rawId) return;
  const target = document.getElementById(rawId);
  if (!target) return;
  window.requestAnimationFrame(() => {
    if (target.classList.contains("screen")) window.scrollTo({ top: 0, behavior: "instant" });
    else target.scrollIntoView({ behavior: reducedMotionQuery.matches ? "auto" : "smooth", block: "start" });
  });
}

window.addEventListener("hashchange", applyInitialLocation);
window.addEventListener("resize", updateShellOffset);
if (document.fonts?.ready) void document.fonts.ready.then(updateShellOffset);

const savedGame = readSavedGame();
let startupMessage = "";
if (savedGame.ok) {
  state = savedGame.state;
  gameStarted = true;
  $("#startupScreen").classList.add("hidden");
} else if (savedGame.reason !== "empty") {
  startupMessage = savedGame.message;
}
renderStartup();
if (startupMessage) $("#startupNotice").textContent = startupMessage;
storeScene = createStoreScene($("#storeScene"));
window.addEventListener("beforeunload", () => storeScene?.dispose(), { once: true });
render({ save: false });
if (savedGame.ok) showSaveStatus("불러옴", savedGame.savedAt);
updateShellOffset();
applyInitialLocation();
updateMenuCostPreview();
if (import.meta.hot) import.meta.hot.dispose(() => storeScene?.dispose());
