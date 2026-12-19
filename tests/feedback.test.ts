// @ts-expect-error Vitest runs in Node, but the browser tsconfig has no Node type definitions.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const mainSource = readFileSync("src/main.ts", "utf8");
const cssSource = readFileSync("src/style.css", "utf8");
import {
  getFranchiseTerminationConfirmation,
  getManagerDismissalConfirmation,
  getMenuRemovalConfirmation,
  getNewGameConfirmation,
  getStaffDismissalConfirmation,
  type ConfirmationCopy,
} from "../src/feedback";

const bannedWords = /(습니다|합니다|입니다|운영 모듈|프리셋)/;

function expectConfirmation(copy: ConfirmationCopy): void {
  expect(copy.title.endsWith("까요?")).toBe(true);
  expect(copy.message.endsWith("요.")).toBe(true);
  expect(copy.cancelLabel).toBe("취소");
  expect(copy.confirmLabel.length).toBeGreaterThan(0);
  for (const value of [copy.title, copy.message, copy.confirmLabel, copy.cancelLabel]) {
    expect(value).not.toMatch(bannedWords);
    expect(value).not.toMatch(/\s{2,}|\n/);
  }
}

describe("confirmation copy", () => {
  it("warns before destructive actions in plain 해요체", () => {
    const newGame = getNewGameConfirmation();
    expectConfirmation(newGame);
    expect(newGame.message).toContain("지워");
    expect(newGame.confirmLabel).toBe("새 게임 시작");

    const menu = getMenuRemovalConfirmation("제육덮밥");
    expectConfirmation(menu);
    expect(menu.title).toContain("제육덮밥");
    expect(menu.message).toContain("되돌릴 수 없어요");
    expect(menu.confirmLabel).toBe("메뉴 삭제");

    const manager = getManagerDismissalConfirmation("한지훈");
    expectConfirmation(manager);
    expect(manager.title).toContain("한지훈");
    expect(manager.message).toContain("자동 운영");
    expect(manager.confirmLabel).toBe("매니저 해고");

    const staff = getStaffDismissalConfirmation("민지", "230,000원");
    expectConfirmation(staff);
    expect(staff.title).toContain("민지");
    expect(staff.message).toContain("230,000원");
    expect(staff.message).toContain("되돌릴 수 없어요");
    expect(staff.confirmLabel).toBe("직원 해고");

    const franchise = getFranchiseTerminationConfirmation("역세권 상권 1호 가맹점");
    expectConfirmation(franchise);
    expect(franchise.title).toContain("역세권 상권 1호 가맹점");
    expect(franchise.message).toContain("로열티");
    expect(franchise.confirmLabel).toBe("계약 해지");
  });

  it("wires the custom dialog, disabled states, and reduced-motion safeguards", () => {
    expect(mainSource).not.toContain("window.confirm(");
    expect(mainSource).toContain('id="confirmDialog"');
    expect(mainSource).toContain("askConfirmation(");
    expect(mainSource).toContain("reducedMotionQuery");
    expect(mainSource).toContain("autoLockReason");
    expect(mainSource).toContain("staffLimitReason");

    expect(cssSource).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(cssSource).toMatch(/input\[type="number"\]:disabled/);
    expect(cssSource).toContain(".toggle-row.is-disabled");
    expect(cssSource).toContain(".confirm-dialog");
    expect(cssSource).toContain("button:disabled::after");
    expect(cssSource).toContain(".disabled-reason");
    expect(mainSource).toContain("aria-describedby");
    expect(mainSource).toContain("cleanStoreReason");
  });
});
