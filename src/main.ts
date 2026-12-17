import * as THREE from "three";
import "./style.css";
import {
  buyStock,
  changeStaff,
  createInitialState,
  runBusinessDay,
  setMenuPrice,
  type BusinessState,
  type DailyReport,
} from "./simulation";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("앱 컨테이너를 찾을 수 없습니다.");

let state: BusinessState = createInitialState();
let sceneCleanup: (() => void) | undefined;

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="EVERWORLD 홈">EVERWORLD <span>BUSINESS</span></a>
    <div class="top-metrics">
      <div><small>보유 현금</small><strong id="cashValue">-</strong></div>
      <div><small>평판</small><strong id="reputationValue">-</strong></div>
      <div><small>영업일</small><strong id="dayValue">-</strong></div>
    </div>
  </header>
  <main class="layout">
    <section class="main-column">
      <div class="intro-row">
        <div><p class="eyebrow">YOUR FIRST BUSINESS</p><h1>작은 식당에서 시작하기</h1><p class="muted">매일의 선택이 가게의 다음 달을 결정한다.</p></div>
        <span class="status-pill" id="businessStatus">영업 준비</span>
      </div>
      <section class="scene-card">
        <div class="scene-heading"><div><p class="eyebrow">STORE VIEW</p><h2>에버월드 식당</h2></div><span class="scene-caption">나의 첫 번째 매장</span></div>
        <div id="storeScene" class="store-scene" aria-label="식당 내부 3D 장면"></div>
        <div class="scene-foot"><span>좌석과 주방 설비는 이후 확장할 수 있어.</span><span>DAY <b id="sceneDay">1</b></span></div>
      </section>
      <section class="report-card">
        <div class="section-heading"><div><p class="eyebrow">DAILY REPORT</p><h2>최근 경영 기록</h2></div><span class="muted">최근 7일</span></div>
        <div id="reportList" class="report-list"><p class="empty-state">아직 영업 기록이 없어. 첫 영업을 시작해 봐.</p></div>
      </section>
    </section>
    <aside class="management-column">
      <section class="panel">
        <div class="section-heading"><div><p class="eyebrow">MANAGEMENT</p><h2>매장 운영</h2></div><span class="live-dot">운영 중</span></div>
        <div class="control-block">
          <div class="control-label"><span>메뉴 평균 가격</span><strong id="priceValue">-</strong></div>
          <div class="button-pair"><button id="priceDown" aria-label="가격 낮추기">−</button><button id="priceUp" aria-label="가격 높이기">+</button></div>
          <p class="hint">가격이 높으면 한 명당 매출은 늘지만 손님이 줄 수 있어.</p>
        </div>
        <div class="control-block">
          <div class="control-label"><span>직원 수</span><strong id="staffValue">-</strong></div>
          <div class="button-pair"><button id="staffDown" aria-label="직원 줄이기">−</button><button id="staffUp" aria-label="직원 늘리기">+</button></div>
          <p class="hint">직원 한 명은 하루 최대 30명의 손님을 응대할 수 있어. 신규 채용에는 비용이 들어.</p>
        </div>
        <div class="control-block">
          <div class="control-label"><span>식재료 재고</span><strong id="inventoryValue">-</strong></div>
          <button id="buyStock" class="secondary-button">식재료 40인분 구매</button>
          <p class="hint">식재료가 부족하면 손님을 모두 받을 수 없어.</p>
        </div>
        <button id="openBusiness" class="primary-button">하루 영업 시작</button>
        <p class="hint bottom-hint">영업하면 매출뿐 아니라 재료비, 임금, 임대료, 공과금과 세금이 계산돼.</p>
      </section>
      <section class="panel market-panel">
        <div class="section-heading"><div><p class="eyebrow">LOCAL MARKET</p><h2>주변 상권</h2></div></div>
        <div class="market-row"><span>경쟁 식당 평균 가격</span><strong id="competitorValue">-</strong></div>
        <div class="market-row"><span>지역 경기 지수</span><strong id="economyValue">-</strong></div>
        <div class="market-row"><span>오늘 예상 수요</span><strong id="demandValue">-</strong></div>
        <p class="hint">경기와 경쟁 업체 가격은 날짜에 따라 조금씩 변해. 예상 수요는 실제 방문객 수와 다를 수 있어.</p>
      </section>
      <section class="panel">
        <div class="section-heading"><div><p class="eyebrow">BUSINESS BASICS</p><h2>손익 구조</h2></div></div>
        <p class="hint">매출에서 재료비·직원 임금·임대료·공과금·세금을 빼면 실제 이익이 남아. 매출이 커도 비용을 관리하지 못하면 적자가 날 수 있어.</p>
      </section>
    </aside>
  </main>
  <footer class="footer">EVERWORLD · BUSINESS SIMULATION · v0.1.3</footer>
`;

const $ = <T extends HTMLElement>(selector: string): T => {
  const element = app!.querySelector<T>(selector);
  if (!element) throw new Error(`화면 요소를 찾을 수 없습니다: ${selector}`);
  return element;
};

function money(value: number): string {
  return `${Math.round(value * 1_000).toLocaleString("ko-KR")}원`;
}

function estimateDemand(current: BusinessState): number {
  const ratio = current.competitorPrice / Math.max(6, current.menuPrice);
  return Math.max(0, Math.round(58 * Math.pow(ratio, 1.15) * (0.65 + current.reputation / 125) * current.economyIndex));
}

function renderReport(report: DailyReport): string {
  const sign = report.netProfit >= 0 ? "+" : "";
  const resultClass = report.netProfit >= 0 ? "positive" : "negative";
  return `
    <article class="report-row">
      <div><strong>제 ${report.day}일 영업</strong><small>손님 ${report.customersServed}명 / 예상 ${report.customersWanted}명</small></div>
      <div class="report-result"><strong class="${resultClass}">${sign}${money(report.netProfit)}</strong><small>매출 ${money(report.revenue)}</small></div>
    </article>
  `;
}

function render(): void {
  $("#cashValue").textContent = money(state.cash);
  $("#reputationValue").textContent = `${Math.round(state.reputation)} / 100`;
  $("#dayValue").textContent = `제 ${state.day}일`;
  $("#sceneDay").textContent = String(state.day);
  $("#priceValue").textContent = `${money(state.menuPrice)} / 인`;
  $("#staffValue").textContent = `${state.staff}명`;
  $("#inventoryValue").textContent = `${Math.floor(state.inventory)}인분`;
  $("#competitorValue").textContent = `${money(state.competitorPrice)} / 인`;
  $("#economyValue").textContent = `${Math.round(state.economyIndex * 100)}%`;
  $("#demandValue").textContent = `약 ${estimateDemand(state)}명`;
  $("#reportList").innerHTML = state.history.length
    ? state.history.slice(0, 7).map(renderReport).join("")
    : '<p class="empty-state">아직 영업 기록이 없어. 첫 영업을 시작해 봐.</p>';
  $("#businessStatus").textContent = state.cash > 0 ? "영업 준비" : "자금 위험";
  $("#staffDown").toggleAttribute("disabled", state.staff <= 1);
  $("#staffUp").toggleAttribute("disabled", state.staff >= 8);
  $("#buyStock").toggleAttribute("disabled", state.inventory >= 250 || state.cash < 4.1);
}

function createStoreScene(mount: HTMLElement): () => void {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d9d2c4");
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(7, 6, 9);
  camera.lookAt(0, 0.8, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfff4df, 0x66584b, 2.1));
  const sunlight = new THREE.DirectionalLight(0xffffff, 2.4);
  sunlight.position.set(-4, 9, 5);
  scene.add(sunlight);

  const materials: THREE.MeshStandardMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const addBox = (width: number, height: number, depth: number, color: string, x: number, y: number, z: number): void => {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
    geometries.push(geometry);
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };

  addBox(10, 0.25, 8, "#a88a67", 0, -0.15, 0);
  addBox(10, 3.8, 0.18, "#eee4d2", 0, 1.75, -4);
  addBox(0.18, 3.8, 8, "#e6d7c0", -5, 1.75, 0);
  addBox(0.18, 3.8, 8, "#e6d7c0", 5, 1.75, 0);
  addBox(3.2, 1.1, 0.9, "#76513d", 0, 0.55, -2.9);
  addBox(3.4, 0.12, 1, "#bd9165", 0, 1.14, -2.9);
  for (const x of [-2.3, 0, 2.3]) {
    addBox(1.15, 0.16, 0.85, "#b78b61", x, 0.72, 0.3);
    for (const z of [-0.35, 0.95]) addBox(0.14, 0.65, 0.14, "#684a38", x, 0.32, z);
    addBox(0.42, 0.12, 0.42, "#54776a", x, 0.48, -0.45);
  }
  addBox(1.5, 0.08, 0.08, "#b77a42", -2.8, 2.6, -3.88);
  addBox(1.5, 0.08, 0.08, "#b77a42", 2.8, 2.6, -3.88);

  const resize = (): void => {
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  let frameId = 0;
  const animate = (): void => {
    frameId = window.requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  animate();

  return () => {
    window.cancelAnimationFrame(frameId);
    observer.disconnect();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

function showMessage(message: string): void {
  const button = $("#openBusiness");
  const previous = button.textContent;
  button.textContent = message;
  window.setTimeout(() => {
    button.textContent = previous;
  }, 1_400);
}

$("#priceDown").addEventListener("click", () => {
  state = setMenuPrice(state, state.menuPrice - 0.5);
  render();
});
$("#priceUp").addEventListener("click", () => {
  state = setMenuPrice(state, state.menuPrice + 0.5);
  render();
});
$("#staffDown").addEventListener("click", () => {
  state = changeStaff(state, -1);
  render();
});
$("#staffUp").addEventListener("click", () => {
  const previousStaff = state.staff;
  state = changeStaff(state, 1);
  if (state.staff === previousStaff) showMessage("채용 비용이 부족해.");
  render();
});
$("#buyStock").addEventListener("click", () => {
  const result = buyStock(state);
  state = result.state;
  showMessage(result.purchased ? `${result.purchased}인분 구매 완료` : "구매할 수 없어.");
  render();
});
$("#openBusiness").addEventListener("click", () => {
  state = runBusinessDay(state);
  render();
});

sceneCleanup = createStoreScene($("#storeScene"));
render();

if (import.meta.hot) {
  import.meta.hot.dispose(() => sceneCleanup?.());
}
