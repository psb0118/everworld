import * as THREE from "three";
import {
  getBusinessType,
  getIndustryModule,
  getInteriorUpgrade,
  getKitchenEquipment,
  getSeatUpgrade,
  type BusinessState,
  type BusinessTypeId,
  type FinancialHealth,
  type StaffRole,
} from "./simulation";

export type StoreSceneStatus = FinancialHealth["level"];
export type SceneFallbackReason = "unsupported" | "context-lost";

export interface StoreSceneTheme {
  background: string;
  floor: string;
  wall: string;
  wallSide: string;
  accent: string;
  accentDark: string;
  trim: string;
  counter: string;
  counterTop: string;
  furniture: string;
  furnitureTop: string;
  rug: string;
}

export const STORE_SCENE_THEMES: Record<BusinessTypeId, StoreSceneTheme> = {
  restaurant: {
    background: "#d9d2c4",
    floor: "#a88a67",
    wall: "#eee4d2",
    wallSide: "#e6d7c0",
    accent: "#ee5a34",
    accentDark: "#b2391c",
    trim: "#684a38",
    counter: "#76513d",
    counterTop: "#bd9165",
    furniture: "#b78b61",
    furnitureTop: "#c99e72",
    rug: "#b55f45",
  },
  cafe: {
    background: "#e1d4c2",
    floor: "#bd956f",
    wall: "#f3eadc",
    wallSide: "#eadcc8",
    accent: "#4f806c",
    accentDark: "#355d4f",
    trim: "#4b392e",
    counter: "#5f4637",
    counterTop: "#d5a86a",
    furniture: "#a67c52",
    furnitureTop: "#e7d2b0",
    rug: "#7b9a82",
  },
  convenience: {
    background: "#d6dfe1",
    floor: "#c7d0ce",
    wall: "#f2f7f7",
    wallSide: "#e3ebec",
    accent: "#2f8f9a",
    accentDark: "#236b74",
    trim: "#334b56",
    counter: "#3c5865",
    counterTop: "#d8b662",
    furniture: "#5d7c88",
    furnitureTop: "#e2ecef",
    rug: "#6ba7ad",
  },
  mart: {
    background: "#ded7c5",
    floor: "#c5baa2",
    wall: "#f6f1e4",
    wallSide: "#eae2cf",
    accent: "#4f8a5b",
    accentDark: "#386442",
    trim: "#4d4235",
    counter: "#4e5a48",
    counterTop: "#b9a16d",
    furniture: "#7a6a52",
    furnitureTop: "#e9dfc8",
    rug: "#8fa674",
  },
  hotel: {
    background: "#d5d1c7",
    floor: "#8b8172",
    wall: "#f4ead9",
    wallSide: "#e9dcc7",
    accent: "#b58a3d",
    accentDark: "#86642a",
    trim: "#3c2d29",
    counter: "#4f3b34",
    counterTop: "#c7a56b",
    furniture: "#8a5f43",
    furnitureTop: "#ead3ae",
    rug: "#b85a44",
  },
  factory: {
    background: "#c8ccd0",
    floor: "#969ba0",
    wall: "#e4e7e8",
    wallSide: "#d4d9dc",
    accent: "#d1782f",
    accentDark: "#9c5520",
    trim: "#3e474d",
    counter: "#4c555c",
    counterTop: "#aeb6ba",
    furniture: "#58636b",
    furnitureTop: "#9ca6ab",
    rug: "#d1a23a",
  },
};

const STATUS_COLORS: Record<StoreSceneStatus, string> = {
  healthy: "#2f8f73",
  caution: "#d6a324",
  warning: "#d9782d",
  critical: "#c7453b",
  closed: "#4c5265",
};

const STATUS_LABELS: Record<StoreSceneStatus, string> = {
  healthy: "영업 중",
  caution: "현금 주의",
  warning: "자금 부족",
  critical: "폐업 위험",
  closed: "폐업",
};

export interface StoreSceneFacilities {
  seatLevel: number;
  kitchenLevel: number;
  interiorLevel: number;
  furnitureCount: number;
  seatLabel: string;
  kitchenLabel: string;
  interiorLabel: string;
  seatName: string;
  kitchenName: string;
  interiorName: string;
}

export interface StoreSceneStaff {
  serviceCount: number;
  kitchenCount: number;
  manager: boolean;
  roles: StaffRole[];
}

export interface StoreSceneModel {
  businessType: BusinessTypeId;
  businessTypeName: string;
  businessName: string;
  storeLabel: string;
  day: number;
  status: StoreSceneStatus;
  statusLabel: string;
  staff: StoreSceneStaff;
  facilities: StoreSceneFacilities;
  summaryText: string;
  ariaLabel: string;
}

export interface StoreSceneController {
  update(model: StoreSceneModel): void;
  dispose(): void;
}

export function getSceneFurnitureCount(businessType: BusinessTypeId, seatLevel: number): number {
  const level = Math.max(1, Math.min(3, Math.round(seatLevel)));
  if (businessType === "hotel") return level + 1;
  if (businessType === "convenience" || businessType === "mart" || businessType === "factory") {
    return level * 2;
  }
  return 1 + level * 2;
}

export function buildStoreSceneModel(
  store: BusinessState,
  options: {
    storeLabel?: string;
    health?: Pick<FinancialHealth, "level" | "label">;
  } = {},
): StoreSceneModel {
  const businessType = getBusinessType(store.businessType);
  const module = getIndustryModule(store.businessType);
  const seat = getSeatUpgrade(store);
  const kitchen = getKitchenEquipment(store);
  const interior = getInteriorUpgrade(store);
  const storeLabel = options.storeLabel ?? "본점";
  const roles = store.employees.slice(0, 8).map((employee) => employee.role);
  const serviceCount = roles.filter((role) => role === "service").length;
  const kitchenCount = roles.filter((role) => role === "kitchen").length;
  const manager = store.manager !== null;
  const status: StoreSceneStatus =
    store.closedOn !== null
      ? "closed"
      : options.health?.level === "closed"
        ? "closed"
        : options.health?.level ?? "healthy";
  const statusLabel = status === "healthy" ? "영업 중" : STATUS_LABELS[status];
  const summaryText = `${storeLabel} · 직원 ${roles.length}명${manager ? " + 매니저" : ""} · ${module.seatLabel} Lv.${seat.level} · ${module.kitchenLabel} Lv.${kitchen.level} · ${module.interiorLabel} Lv.${interior.level}`;
  return {
    businessType: store.businessType,
    businessTypeName: businessType.name,
    businessName: store.businessName,
    storeLabel,
    day: store.day,
    status,
    statusLabel,
    staff: { serviceCount, kitchenCount, manager, roles },
    facilities: {
      seatLevel: seat.level,
      kitchenLevel: kitchen.level,
      interiorLevel: interior.level,
      furnitureCount: getSceneFurnitureCount(store.businessType, seat.level),
      seatLabel: module.seatLabel,
      kitchenLabel: module.kitchenLabel,
      interiorLabel: module.interiorLabel,
      seatName: seat.name,
      kitchenName: kitchen.name,
      interiorName: interior.name,
    },
    summaryText,
    ariaLabel: `${store.businessName} ${businessType.name} 내부. ${statusLabel}. 직원 ${roles.length}명${manager ? ", 매니저 1명" : ""}. ${module.seatLabel} ${seat.level}단계, ${module.kitchenLabel} ${kitchen.level}단계, ${module.interiorLabel} ${interior.level}단계.`,
  };
}

function fallbackReasonText(reason: SceneFallbackReason): string {
  return reason === "context-lost"
    ? "3D 그래픽 연결이 끊겨 2D 매장 요약으로 대신 보여요."
    : "WebGL을 사용할 수 없어 2D 매장 요약으로 대신 보여요.";
}

export function renderSceneFallback(
  model: StoreSceneModel,
  reason: SceneFallbackReason = "unsupported",
): string {
  const theme = STORE_SCENE_THEMES[model.businessType];
  const props = Array.from(
    { length: Math.min(7, model.facilities.furnitureCount) },
    () => '<span class="fallback-prop"></span>',
  ).join("");
  const staff = [
    ...Array.from({ length: model.staff.serviceCount }, () => '<span class="fallback-person service"></span>'),
    ...Array.from({ length: model.staff.kitchenCount }, () => '<span class="fallback-person kitchen"></span>'),
    ...(model.staff.manager ? ['<span class="fallback-person manager"></span>'] : []),
  ].join("");
  const totalStaff = model.staff.serviceCount + model.staff.kitchenCount;
  return `
    <div class="scene-fallback" data-scene-fallback="${reason}">
      <div class="scene-fallback-copy">
        <strong>3D 화면을 표시할 수 없어요</strong>
        <p>${fallbackReasonText(reason)}</p>
      </div>
      <div class="scene-fallback-plan" aria-hidden="true" style="--scene-wall:${theme.wall};--scene-floor:${theme.floor};--scene-furniture:${theme.furniture};--scene-counter:${theme.counter};">
        <span class="fallback-counter"></span>
        <div class="fallback-props">${props}</div>
        <div class="fallback-staff">${staff || '<span class="fallback-empty">직원 없음</span>'}</div>
      </div>
      <dl class="scene-fallback-facts">
        <div><dt>업종</dt><dd>${model.businessTypeName} · ${model.storeLabel}</dd></div>
        <div><dt>상태</dt><dd>${model.statusLabel}</dd></div>
        <div><dt>직원</dt><dd>${totalStaff}명${model.staff.manager ? " + 매니저" : ""}</dd></div>
        <div><dt>시설</dt><dd>${model.facilities.seatLabel} ${model.facilities.seatLevel} · ${model.facilities.kitchenLabel} ${model.facilities.kitchenLevel} · ${model.facilities.interiorLabel} ${model.facilities.interiorLevel}</dd></div>
      </dl>
    </div>
  `;
}

interface MeshOptions {
  roughness?: number;
  metalness?: number;
}

interface SceneBuilder {
  group: THREE.Group;
  box(
    parent: THREE.Object3D,
    width: number,
    height: number,
    depth: number,
    color: string,
    x: number,
    y: number,
    z: number,
    options?: MeshOptions,
  ): THREE.Mesh;
  cylinder(
    parent: THREE.Object3D,
    radius: number,
    height: number,
    color: string,
    x: number,
    y: number,
    z: number,
    options?: MeshOptions,
  ): THREE.Mesh;
  sphere(
    parent: THREE.Object3D,
    diameter: number,
    color: string,
    x: number,
    y: number,
    z: number,
    options?: MeshOptions,
  ): THREE.Mesh;
  cone(
    parent: THREE.Object3D,
    radius: number,
    height: number,
    color: string,
    x: number,
    y: number,
    z: number,
    options?: MeshOptions,
  ): THREE.Mesh;
}

type Point = readonly [number, number];

function pickStaffSpot(spots: readonly Point[], index: number, fallbackZ: number): Point {
  const direct = spots[index];
  if (direct) return direct;
  const overflow = index - spots.length;
  return [-3.3 + (overflow % 4) * 2.2, fallbackZ - Math.floor(overflow / 4) * 0.75];
}

function addStaffFigure(
  b: SceneBuilder,
  parent: THREE.Object3D,
  x: number,
  z: number,
  role: StaffRole | "manager",
  index: number,
): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(1.18);
  parent.add(group);
  const bodyColor = role === "service" ? "#ee5a34" : role === "kitchen" ? "#e5b33c" : "#3d4b72";
  const skin = ["#f0c7a1", "#dfb08a", "#c9946e"][index % 3];
  const hair = ["#3a2f2b", "#533b2d", "#2f313b"][index % 3];
  b.box(group, 0.46, 0.04, 0.46, "#3b3e50", 0, 0.02, 0, { roughness: 1 });
  b.box(group, 0.27, 0.34, 0.27, "#3f4052", 0, 0.2, 0);
  b.box(group, 0.42, 0.48, 0.28, bodyColor, 0, 0.6, 0);
  b.box(group, 0.32, 0.26, 0.05, "#fff7ea", 0, 0.57, 0.16);
  b.sphere(group, 0.3, skin, 0, 0.99, 0);
  b.box(group, 0.32, 0.12, 0.3, hair, 0, 1.12, -0.02);
  if (role === "kitchen") {
    b.cylinder(group, 0.15, 0.1, "#fff7ea", 0, 1.22, 0);
  } else if (role === "manager") {
    b.box(group, 0.1, 0.2, 0.05, "#fff7ea", 0, 0.67, 0.18);
  }
}

function placeStaff(
  b: SceneBuilder,
  parent: THREE.Object3D,
  model: StoreSceneModel,
  serviceSpots: readonly Point[],
  kitchenSpots: readonly Point[],
  managerSpot: Point,
): void {
  if (model.status === "closed") return;
  let serviceIndex = 0;
  let kitchenIndex = 0;
  for (const role of model.staff.roles) {
    if (role === "service") {
      const [x, z] = pickStaffSpot(serviceSpots, serviceIndex, 2.9);
      addStaffFigure(b, parent, x, z, role, serviceIndex);
      serviceIndex += 1;
    } else {
      const [x, z] = pickStaffSpot(kitchenSpots, kitchenIndex, -3.55);
      addStaffFigure(b, parent, x, z, role, kitchenIndex);
      kitchenIndex += 1;
    }
  }
  if (model.staff.manager) {
    addStaffFigure(b, parent, managerSpot[0], managerSpot[1], "manager", 0);
  }
}

function addPlant(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, scale = 1): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.cylinder(group, 0.22 * scale, 0.32 * scale, "#c77a52", 0, 0.16 * scale, 0);
  b.cone(group, 0.32 * scale, 0.72 * scale, "#4f8b63", 0, 0.68 * scale, 0);
  b.sphere(group, 0.4 * scale, "#70ad7d", 0, 0.85 * scale, 0);
}

function addPendant(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  b.cylinder(parent, 0.025, 0.65, theme.trim, x, 3.25, z);
  b.sphere(parent, 0.32, "#ffe4a3", x, 2.88, z, { roughness: 0.55 });
}

function addRoomShell(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  b.box(group, 10, 0.25, 8, theme.floor, 0, -0.15, 0);
  b.box(group, 10, 3.8, 0.18, theme.wall, 0, 1.75, -4.05);
  b.box(group, 0.18, 3.8, 8, theme.wallSide, -5.05, 1.75, 0);
  b.box(group, 0.18, 0.38, 8, theme.wallSide, 5.05, 0.19, 0);
  b.box(group, 0.22, 3.8, 0.22, theme.wallSide, 5.05, 1.75, -3.95);
  b.box(group, 9.7, 0.16, 0.12, theme.trim, 0, 0.08, -3.92);
  b.box(group, 0.12, 0.16, 7.7, theme.trim, -4.92, 0.08, 0);
  b.box(group, 0.12, 0.16, 7.7, theme.trim, 4.92, 0.08, 0);
  const signColor = model.status === "closed" ? "#4b5061" : theme.accent;
  b.box(group, 3.6, 0.62, 0.12, signColor, 0, 3.08, -3.9);
  b.box(group, 2.4, 0.1, 0.04, "#fff7e6", 0, 3.08, -3.82);
  b.box(group, 0.32, 0.32, 0.06, STATUS_COLORS[model.status], 1.45, 3.08, -3.82);
}

function addInteriorDecor(
  b: SceneBuilder,
  parent: THREE.Object3D,
  model: StoreSceneModel,
  theme: StoreSceneTheme,
): void {
  const level = model.facilities.interiorLevel;
  if (level < 2) return;
  const isFactory = model.businessType === "factory";
  if (["restaurant", "cafe", "hotel"].includes(model.businessType)) {
    b.box(parent, 3.8, 0.03, 2.5, theme.rug, 0, -0.01, 1.2, { roughness: 1 });
  }
  if (isFactory) {
    b.box(parent, 0.16, 0.72, 0.16, "#e0a33a", -4.3, 0.36, 2.95);
    b.box(parent, 0.16, 0.72, 0.16, "#e0a33a", 4.3, 0.36, 2.95);
  } else {
    addPlant(b, parent, -4.3, 2.95);
    addPlant(b, parent, 4.3, 2.95);
  }
  b.box(parent, 0.05, 0.9, 1.3, theme.accent, -4.94, 2.3, 0.5);
  b.box(parent, 0.05, 0.9, 1.3, theme.accent, 4.94, 2.3, 0.5);
  if (level >= 3) {
    if (isFactory) {
      b.box(parent, 0.16, 0.72, 0.16, "#e0a33a", -4.3, 0.36, 0.2);
      b.box(parent, 0.16, 0.72, 0.16, "#e0a33a", 4.3, 0.36, 0.2);
    } else {
      addPlant(b, parent, -4.3, -2.9, 0.85);
      addPlant(b, parent, 4.3, -2.9, 0.85);
    }
    b.box(parent, 9.4, 0.08, 0.06, theme.accent, 0, 0.35, -3.94);
    addPendant(b, parent, -2.3, 1.1, theme);
    addPendant(b, parent, 0, 1.1, theme);
    addPendant(b, parent, 2.3, 1.1, theme);
  }
}

function addRectTable(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, 1.15, 0.09, 0.85, theme.furnitureTop, 0, 0.72, 0);
  b.cylinder(group, 0.11, 0.66, theme.trim, 0, 0.36, 0);
  b.cylinder(group, 0.24, 0.05, theme.trim, 0, 0.05, 0);
  for (const dz of [-0.65, 0.65]) {
    b.box(group, 0.42, 0.07, 0.38, theme.furniture, 0, 0.43, dz);
    b.box(group, 0.42, 0.36, 0.06, theme.furniture, 0, 0.62, dz + Math.sign(dz) * 0.19);
    b.box(group, 0.07, 0.4, 0.07, theme.trim, 0, 0.22, dz);
  }
}

function addRoundTable(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.cylinder(group, 0.55, 0.08, theme.furnitureTop, 0, 0.72, 0);
  b.cylinder(group, 0.07, 0.64, theme.trim, 0, 0.36, 0);
  b.cylinder(group, 0.27, 0.05, theme.trim, 0, 0.04, 0);
  for (const dx of [-0.72, 0.72]) {
    b.cylinder(group, 0.19, 0.07, theme.furniture, dx, 0.44, 0);
    b.cylinder(group, 0.04, 0.38, theme.trim, dx, 0.2, 0);
  }
}

function addRetailShelf(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, 1.55, 0.09, 0.6, theme.furniture, 0, 0.12, 0);
  b.box(group, 1.55, 0.08, 0.6, theme.furniture, 0, 1.62, 0);
  b.box(group, 0.08, 1.5, 0.56, theme.trim, -0.72, 0.87, 0);
  b.box(group, 0.08, 1.5, 0.56, theme.trim, 0.72, 0.87, 0);
  b.box(group, 1.4, 0.06, 0.5, theme.furnitureTop, 0, 0.58, 0);
  const products = [theme.accent, "#e7c55d", "#6aa890"];
  for (let index = 0; index < 3; index += 1) {
    b.box(group, 0.22, 0.22, 0.28, products[index], -0.45 + index * 0.45, 0.79, 0);
  }
}

function addCounter(
  b: SceneBuilder,
  parent: THREE.Object3D,
  x: number,
  z: number,
  width: number,
  theme: StoreSceneTheme,
): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, width, 0.88, 0.85, theme.counter, 0, 0.44, 0);
  b.box(group, width + 0.15, 0.1, 0.95, theme.counterTop, 0, 0.93, 0);
  b.box(group, width * 0.88, 0.38, 0.05, theme.accent, 0, 0.46, 0.45);
  b.box(group, 0.48, 0.24, 0.36, theme.trim, width * 0.26, 1.1, 0);
  b.box(group, 0.34, 0.06, 0.26, "#f8d985", width * 0.26, 1.07, 0.22);
}

function addRetailFridge(
  b: SceneBuilder,
  parent: THREE.Object3D,
  x: number,
  z: number,
  width: number,
  height: number,
  theme: StoreSceneTheme,
): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, width, height, 0.62, "#d5e2e5", 0, height / 2, 0);
  b.box(group, width - 0.14, height - 0.5, 0.05, "#bfe0e6", 0, height / 2 + 0.05, 0.33);
  b.box(group, width - 0.24, 0.08, 0.04, theme.accent, 0, height * 0.48, 0.36);
  b.box(group, width - 0.24, 0.08, 0.04, theme.accent, 0, height * 0.25, 0.36);
  b.box(group, width - 0.24, 0.08, 0.04, "#e7c55d", 0, height * 0.72, 0.36);
}

function addProduceStand(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, 1.4, 0.55, 0.75, theme.furniture, 0, 0.3, 0);
  b.box(group, 1.45, 0.08, 0.8, theme.furnitureTop, 0, 0.6, 0);
  const produce = ["#6aa890", "#e7c55d", "#c97c5a"];
  for (let index = 0; index < 3; index += 1) {
    b.sphere(group, 0.26, produce[index], -0.42 + index * 0.42, 0.78, 0.05);
  }
}

function addLoungeSeat(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, 1.4, 0.42, 0.72, theme.furniture, 0, 0.32, 0);
  b.box(group, 1.25, 0.12, 0.62, theme.furnitureTop, 0, 0.58, 0.04);
  b.box(group, 1.4, 0.55, 0.18, theme.furniture, 0, 0.72, -0.34);
  b.box(group, 0.12, 0.35, 0.64, theme.furniture, -0.75, 0.48, 0);
  b.box(group, 0.12, 0.35, 0.64, theme.furniture, 0.75, 0.48, 0);
  b.cylinder(group, 0.28, 0.05, theme.counterTop, 0, 0.42, 0.75);
  b.cylinder(group, 0.05, 0.4, theme.trim, 0, 0.21, 0.75);
}

function addMachine(b: SceneBuilder, parent: THREE.Object3D, x: number, theme: StoreSceneTheme, tier: number): void {
  const group = new THREE.Group();
  group.position.set(x, 0, -3.05);
  parent.add(group);
  b.box(group, 1.65, 1.5, 1.0, "#748089", 0, 0.8, 0);
  b.box(group, 1.7, 0.16, 1.1, theme.trim, 0, 1.62, 0);
  b.box(group, 1.1, 0.55, 0.06, "#4d5860", 0, 0.92, 0.53);
  b.box(group, 0.24, 0.18, 0.08, tier >= 2 ? theme.accent : "#d1a23a", 0.52, 1.28, 0.53);
  b.cylinder(group, 0.12, 0.7, "#9aa4aa", -0.48, 1.92, -0.15);
  if (tier >= 3) b.box(group, 0.9, 0.2, 0.22, theme.accentDark, 0.3, 1.42, 0.05);
}

function addFactoryCrate(b: SceneBuilder, parent: THREE.Object3D, x: number, z: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  b.box(group, 0.9, 0.55, 0.72, theme.furniture, 0, 0.3, 0);
  b.box(group, 0.78, 0.32, 0.6, theme.furnitureTop, 0, 0.74, 0);
}

function addHotelDoor(b: SceneBuilder, parent: THREE.Object3D, x: number, theme: StoreSceneTheme): void {
  const group = new THREE.Group();
  group.position.set(x, 0, -3.94);
  parent.add(group);
  b.box(group, 1.0, 2.4, 0.08, theme.trim, 0, 1.25, 0);
  b.box(group, 0.8, 2.05, 0.05, theme.furniture, 0, 1.18, 0.06);
  b.sphere(group, 0.1, "#e8c16a", 0.27, 1.1, 0.1);
}

function buildRestaurant(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  addCounter(b, group, 0, -2.9, 3.2, theme);
  b.box(group, 1.5, 0.08, 0.08, theme.furniture, -2.8, 2.6, -3.88);
  b.box(group, 1.5, 0.08, 0.08, theme.furniture, 2.8, 2.6, -3.88);
  b.box(group, 1.5, 0.08, 0.08, theme.furniture, -2.8, 2.16, -3.88);
  b.box(group, 1.5, 0.08, 0.08, theme.furniture, 2.8, 2.16, -3.88);
  const kitchen = model.facilities.kitchenLevel;
  b.box(group, 1.5, 0.78, 0.4, "#9aa0a6", -1.1, 0.65, -3.74);
  b.box(group, 1.35, 0.12, 0.36, theme.trim, -1.1, 1.1, -3.74);
  b.cylinder(group, 0.22, 0.16, "#6f737d", -1.35, 1.24, -3.74);
  b.cylinder(group, 0.18, 0.14, "#6f737d", -0.85, 1.23, -3.74);
  if (kitchen >= 2) {
    b.box(group, 1.05, 0.78, 0.4, "#9aa0a6", 0.55, 0.65, -3.74);
    b.box(group, 1.1, 0.12, 0.36, theme.trim, 0.55, 1.1, -3.74);
    b.box(group, 2.9, 0.22, 0.65, "#7f858c", 0, 2.95, -3.5);
  }
  if (kitchen >= 3) {
    b.box(group, 0.95, 0.72, 0.4, "#a9afb4", 1.85, 0.62, -3.74);
    b.box(group, 0.8, 0.12, 0.34, theme.accent, 1.85, 1.04, -3.74);
  }
  const tableSpots: Point[] = [
    [-2.8, 0.3],
    [0, 0.4],
    [2.8, 0.3],
    [-2.2, 2.0],
    [2.2, 2.0],
    [-3.7, 1.2],
    [3.7, 1.2],
  ];
  for (const [x, z] of tableSpots.slice(0, model.facilities.furnitureCount)) addRectTable(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [-3.9, -0.8],
      [3.9, -0.8],
      [-0.7, 1.25],
      [0.7, 1.25],
    ],
    [
      [-0.2, -3.4],
      [0.8, -3.4],
      [1.7, -3.4],
    ],
    [0, -1.65],
  );
  addInteriorDecor(b, group, model, theme);
}

function buildCafe(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  addCounter(b, group, -1.1, -2.85, 4.4, theme);
  b.box(group, 0.9, 0.55, 0.55, "#56616b", -2.7, 1.26, -2.85);
  b.box(group, 0.72, 0.12, 0.45, theme.furnitureTop, -2.7, 1.59, -2.85);
  b.cylinder(group, 0.18, 0.28, "#e5e9ec", -2.95, 1.78, -2.85);
  b.cylinder(group, 0.16, 0.26, "#e5e9ec", -2.45, 1.77, -2.85);
  const kitchen = model.facilities.kitchenLevel;
  if (kitchen >= 2) {
    b.box(group, 0.72, 0.45, 0.5, "#d9e7eb", 0.25, 1.21, -2.85);
    b.box(group, 0.62, 0.28, 0.05, "#f3d9a0", 0.25, 1.24, -2.57);
  }
  if (kitchen >= 3) {
    b.box(group, 1.15, 0.42, 0.55, "#d9e7eb", 1.2, 1.2, -2.85);
    b.box(group, 1.0, 0.25, 0.05, "#f0c77f", 1.2, 1.23, -2.54);
  }
  b.box(group, 1.6, 0.08, 0.08, theme.furniture, -2.8, 2.55, -3.88);
  b.box(group, 1.6, 0.08, 0.08, theme.furniture, 1.8, 2.55, -3.88);
  for (const x of [-3.3, -2.8, -2.3, 1.3, 1.8, 2.3]) {
    b.cylinder(group, 0.09, 0.18, "#f3eadc", x, 2.68, -3.88);
  }
  const tableSpots: Point[] = [
    [-2.8, 0.6],
    [0.1, 1.0],
    [2.9, 0.6],
    [-2.4, 2.4],
    [2.5, 2.4],
    [-3.7, 1.7],
    [3.7, 1.7],
  ];
  for (const [x, z] of tableSpots.slice(0, model.facilities.furnitureCount)) addRoundTable(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [-2.0, -3.5],
      [0.0, -3.5],
      [1.9, -3.5],
      [-1.2, -1.75],
    ],
    [
      [2.7, -3.5],
      [3.6, -3.5],
      [-3.9, -3.3],
    ],
    [1.1, -1.65],
  );
  addInteriorDecor(b, group, model, theme);
}

function buildConvenience(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  addRetailFridge(b, group, -2.8, -3.55, 3.4, 2.35, theme);
  addCounter(b, group, 2.85, -2.85, 2.35, theme);
  const kitchen = model.facilities.kitchenLevel;
  b.box(group, 0.72, 1.5, 0.5, "#7c878d", 3.9, 0.85, -3.55);
  if (kitchen >= 2) b.box(group, 0.72, 1.2, 0.5, "#8c979c", 3.9, 0.7, -2.9);
  if (kitchen >= 3) {
    b.box(group, 0.64, 0.9, 0.5, "#77858c", 3.9, 0.55, -2.3);
    b.box(group, 0.78, 0.12, 0.56, theme.accent, 3.9, 1.62, -3.55);
  }
  const shelfSpots: Point[] = [
    [-2.9, 0.2],
    [0.3, 0.2],
    [-2.9, 1.8],
    [0.3, 1.8],
    [-2.9, -1.3],
    [0.3, -1.3],
  ];
  for (const [x, z] of shelfSpots.slice(0, model.facilities.furnitureCount)) addRetailShelf(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [2.5, -3.45],
      [3.4, -3.45],
      [1.7, -1.8],
      [2.3, 0.4],
    ],
    [
      [4.1, -2.2],
      [-3.9, -2.3],
      [-4.1, -0.9],
    ],
    [1.2, -2.45],
  );
  addInteriorDecor(b, group, model, theme);
}

function buildMart(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  addCounter(b, group, 3.0, -2.85, 2.15, theme);
  const kitchen = model.facilities.kitchenLevel;
  addRetailFridge(b, group, -2.8, -3.55, 2.6, 2.35, theme);
  if (kitchen >= 2) addRetailFridge(b, group, -0.3, -3.55, 2.3, 2.35, theme);
  if (kitchen >= 3) {
    addRetailFridge(b, group, 1.8, -3.55, 1.4, 2.35, theme);
    b.box(group, 0.8, 0.35, 0.55, theme.accent, 3.0, 1.45, -3.7);
  }
  const standSpots: Point[] = [
    [-2.9, 0.35],
    [0.0, 0.35],
    [-2.9, 2.0],
    [0.0, 2.0],
    [-3.9, 1.2],
    [1.2, 1.2],
  ];
  for (const [x, z] of standSpots.slice(0, model.facilities.furnitureCount)) addProduceStand(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [2.5, -3.45],
      [3.5, -3.45],
      [1.6, -1.8],
      [2.6, 0.2],
    ],
    [
      [4.05, -2.2],
      [-3.9, -2.4],
      [-3.9, -1.0],
    ],
    [1.2, -2.3],
  );
  addInteriorDecor(b, group, model, theme);
}

function buildHotel(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  addCounter(b, group, 0, -2.85, 3.5, theme);
  b.box(group, 1.9, 0.6, 0.08, theme.accent, 0, 2.65, -3.88);
  b.box(group, 1.6, 0.16, 0.05, "#fff7e6", 0, 2.65, -3.82);
  const doorSpots = [-3.9, 3.9, -2.6, 2.6];
  for (const x of doorSpots.slice(0, Math.min(4, model.facilities.furnitureCount))) addHotelDoor(b, group, x, theme);
  const kitchen = model.facilities.kitchenLevel;
  b.box(group, 1.05, 0.82, 0.55, theme.furniture, 2.2, 0.65, -3.45);
  b.box(group, 0.95, 0.1, 0.45, theme.furnitureTop, 2.2, 1.1, -3.45);
  if (kitchen >= 2) {
    b.box(group, 0.72, 0.42, 0.45, "#c9ced1", 2.2, 1.35, -3.45);
    b.box(group, 0.5, 0.22, 0.05, theme.accent, 2.2, 1.38, -3.2);
  }
  if (kitchen >= 3) {
    b.box(group, 1.0, 0.8, 0.5, theme.furniture, -2.2, 0.64, -3.45);
    b.cylinder(group, 0.2, 0.24, "#c9ced1", -2.2, 1.18, -3.45);
  }
  const loungeSpots: Point[] = [
    [-2.7, 0.6],
    [2.7, 0.6],
    [-2.5, 2.2],
    [2.5, 2.2],
  ];
  for (const [x, z] of loungeSpots.slice(0, model.facilities.furnitureCount)) addLoungeSeat(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [-0.7, -3.5],
      [0.7, -3.5],
      [1.6, -3.5],
      [-1.6, -1.7],
    ],
    [
      [3.6, -2.2],
      [-3.7, -1.1],
      [3.8, 1.5],
    ],
    [-1.8, -1.8],
  );
  addInteriorDecor(b, group, model, theme);
}

function buildFactory(b: SceneBuilder, model: StoreSceneModel, theme: StoreSceneTheme): void {
  const group = b.group;
  b.box(group, 9.0, 0.04, 0.14, theme.rug, 0, 0.02, 3.62);
  const kitchen = model.facilities.kitchenLevel;
  const machineSpots = [-2.7, 0, 2.7];
  for (const x of machineSpots.slice(0, kitchen)) addMachine(b, group, x, theme, kitchen);
  b.box(group, 7.0, 0.15, 0.9, "#4b5056", 0, 0.62, -0.4);
  b.box(group, 6.8, 0.05, 0.72, theme.furnitureTop, 0, 0.72, -0.4);
  for (const x of [-3.1, -1.05, 1.05, 3.1]) b.box(group, 0.12, 0.58, 0.12, theme.trim, x, 0.3, -0.4);
  for (let index = 0; index < 3; index += 1) {
    b.box(group, 0.72, 0.36, 0.52, [theme.accent, "#e7c55d", "#6aa890"][index], -2.3 + index * 2.2, 0.95, -0.4);
  }
  const crateSpots: Point[] = [
    [-4.2, 1.5],
    [4.2, 1.5],
    [-4.2, 2.7],
    [4.2, 2.7],
    [-2.9, 2.15],
    [2.9, 2.15],
  ];
  for (const [x, z] of crateSpots.slice(0, model.facilities.furnitureCount)) addFactoryCrate(b, group, x, z, theme);
  placeStaff(
    b,
    group,
    model,
    [
      [-3.2, 0.7],
      [0, 0.8],
      [3.0, 0.7],
      [-4.0, 0.2],
    ],
    [
      [-1.4, -3.45],
      [1.4, -3.45],
      [-3.9, -2.2],
    ],
    [0, -1.7],
  );
  addInteriorDecor(b, group, model, theme);
}

type GeometrySet = Record<"box" | "cylinder" | "sphere" | "cone", THREE.BufferGeometry>;

function buildStoreRoot(
  model: StoreSceneModel,
  getMaterial: MaterialFactory,
  geometries: GeometrySet,
): THREE.Group {
  const group = new THREE.Group();
  const builder: SceneBuilder = {
    group,
    box: (parent, width, height, depth, color, x, y, z, options) => {
      const mesh = new THREE.Mesh(geometries.box, getMaterial(color, options));
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, depth);
      parent.add(mesh);
      return mesh;
    },
    cylinder: (parent, radius, height, color, x, y, z, options) => {
      const mesh = new THREE.Mesh(geometries.cylinder, getMaterial(color, options));
      mesh.position.set(x, y, z);
      mesh.scale.set(radius * 2, height, radius * 2);
      parent.add(mesh);
      return mesh;
    },
    sphere: (parent, diameter, color, x, y, z, options) => {
      const mesh = new THREE.Mesh(geometries.sphere, getMaterial(color, options));
      mesh.position.set(x, y, z);
      mesh.scale.set(diameter, diameter, diameter);
      parent.add(mesh);
      return mesh;
    },
    cone: (parent, radius, height, color, x, y, z, options) => {
      const mesh = new THREE.Mesh(geometries.cone, getMaterial(color, options));
      mesh.position.set(x, y, z);
      mesh.scale.set(radius * 2, height, radius * 2);
      parent.add(mesh);
      return mesh;
    },
  };
  const theme = STORE_SCENE_THEMES[model.businessType];
  addRoomShell(builder, model, theme);
  switch (model.businessType) {
    case "restaurant":
      buildRestaurant(builder, model, theme);
      break;
    case "cafe":
      buildCafe(builder, model, theme);
      break;
    case "convenience":
      buildConvenience(builder, model, theme);
      break;
    case "mart":
      buildMart(builder, model, theme);
      break;
    case "hotel":
      buildHotel(builder, model, theme);
      break;
    case "factory":
      buildFactory(builder, model, theme);
      break;
  }
  return group;
}

type MaterialFactory = (color: string, options?: MeshOptions) => THREE.MeshStandardMaterial;

function sceneFingerprint(model: StoreSceneModel): string {
  return [
    model.businessType,
    model.storeLabel,
    model.status,
    model.facilities.seatLevel,
    model.facilities.kitchenLevel,
    model.facilities.interiorLevel,
    model.staff.manager ? "manager" : "-",
    model.staff.roles.join(","),
  ].join("|");
}

function getBackdrop(status: StoreSceneStatus, background: string): THREE.Color {
  const color = new THREE.Color(background);
  if (status === "closed") return new THREE.Color("#2e3242");
  if (status === "critical") return color.multiplyScalar(0.72);
  if (status === "warning") return color.multiplyScalar(0.84);
  if (status === "caution") return color.multiplyScalar(0.93);
  return color;
}

function getLighting(status: StoreSceneStatus): { hemisphere: number; sun: number } {
  switch (status) {
    case "closed":
      return { hemisphere: 0.8, sun: 0.7 };
    case "critical":
      return { hemisphere: 1.4, sun: 1.6 };
    case "warning":
      return { hemisphere: 1.7, sun: 1.9 };
    case "caution":
      return { hemisphere: 1.9, sun: 2.2 };
    default:
      return { hemisphere: 2.1, sun: 2.4 };
  }
}

interface WebGLSceneHandle {
  update(model: StoreSceneModel): void;
  dispose(): void;
}

function createWebGLScene(
  mount: HTMLElement,
  onContextLost: (reason: SceneFallbackReason) => void,
): WebGLSceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d9d2c4");
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(7, 6.2, 9.2);
  camera.lookAt(0, 0.9, -0.5);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);

  const hemisphere = new THREE.HemisphereLight(0xfff4df, 0x66584b, 2.1);
  const sunlight = new THREE.DirectionalLight(0xffffff, 2.4);
  sunlight.position.set(-4, 9, 5);
  scene.add(hemisphere, sunlight);

  const geometries: GeometrySet = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
    sphere: new THREE.SphereGeometry(0.5, 16, 12),
    cone: new THREE.ConeGeometry(0.5, 1, 12),
  };
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const getMaterial: MaterialFactory = (color, options = {}) => {
    const roughness = options.roughness ?? 0.88;
    const metalness = options.metalness ?? 0;
    const key = `${color}:${roughness}:${metalness}`;
    const cached = materials.get(key);
    if (cached) return cached;
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materials.set(key, material);
    return material;
  };

  let root: THREE.Group | null = null;
  let lastFingerprint = "";
  let disposed = false;

  const render = (): void => {
    if (disposed) return;
    renderer.render(scene, camera);
  };
  const resize = (): void => {
    if (disposed) return;
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };
  const handleLost = (event: Event): void => {
    event.preventDefault();
    onContextLost("context-lost");
  };
  renderer.domElement.addEventListener("webglcontextlost", handleLost);
  const observer = new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  const update = (model: StoreSceneModel): void => {
    if (disposed) return;
    scene.background = getBackdrop(model.status, STORE_SCENE_THEMES[model.businessType].background);
    const lighting = getLighting(model.status);
    hemisphere.intensity = lighting.hemisphere;
    sunlight.intensity = lighting.sun;
    const fingerprint = sceneFingerprint(model);
    if (fingerprint === lastFingerprint) return;
    lastFingerprint = fingerprint;
    if (root) scene.remove(root);
    root = buildStoreRoot(model, getMaterial, geometries);
    scene.add(root);
    resize();
  };

  return {
    update,
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", handleLost);
      if (root) scene.remove(root);
      for (const geometry of Object.values(geometries)) geometry.dispose();
      for (const material of materials.values()) material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function supportsWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function createStoreScene(mount: HTMLElement): StoreSceneController {
  let model: StoreSceneModel | null = null;
  let webgl: WebGLSceneHandle | null = null;
  let fallbackMode = false;
  let fallbackReason: SceneFallbackReason = "unsupported";
  let disposed = false;

  const renderFallback = (): void => {
    if (!model) return;
    mount.classList.add("scene-fallback-active");
    mount.innerHTML = renderSceneFallback(model, fallbackReason);
  };

  const switchToFallback = (reason: SceneFallbackReason): void => {
    fallbackMode = true;
    fallbackReason = reason;
    if (webgl) {
      const current = webgl;
      webgl = null;
      try {
        current.dispose();
      } catch {
        mount.replaceChildren();
      }
    }
    renderFallback();
  };

  try {
    if (!supportsWebGL()) throw new Error("WebGL is not available.");
    mount.classList.remove("scene-fallback-active");
    webgl = createWebGLScene(mount, switchToFallback);
  } catch (error) {
    console.warn("3D 매장 장면을 초기화하지 못해 2D 요약으로 대체합니다.", error);
    fallbackMode = true;
    fallbackReason = "unsupported";
    mount.replaceChildren();
  }

  return {
    update(next) {
      if (disposed) return;
      model = next;
      if (fallbackMode || !webgl) {
        renderFallback();
        return;
      }
      try {
        webgl.update(next);
      } catch (error) {
        console.warn("3D 매장 장면을 갱신하지 못해 2D 요약으로 대체합니다.", error);
        switchToFallback("unsupported");
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (webgl) {
        webgl.dispose();
        webgl = null;
      }
      mount.innerHTML = "";
      mount.classList.remove("scene-fallback-active");
    },
  };
}
