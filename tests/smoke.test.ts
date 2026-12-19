// @ts-expect-error Vitest runs in Node, but the browser tsconfig has no Node type definitions.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const mainSource = readFileSync("src/main.ts", "utf8");

describe("app smoke", () => {
  it("renders the main screens", () => {
    expect(mainSource).toContain('id="startupScreen"');
    expect(mainSource).toContain('id="opsScreen"');
    expect(mainSource).toContain('id="expandScreen"');
    expect(mainSource).toContain('id="closureScreen"');
  });

  it("wires the primary actions", () => {
    expect(mainSource).toContain("#startBusiness");
    expect(mainSource).toContain("#runDayAction");
    expect(mainSource).toContain("#openBusiness");
    expect(mainSource).toContain("#newGame");
  });
});