import { describe, expect, it } from "vitest";
import { getModalTabTarget } from "../src/modalAccessibility";

describe("modal keyboard focus", () => {
  it("wraps forward Tab from the last focusable control to the first", () => {
    expect(getModalTabTarget(3, 4, false)).toBe("first");
  });

  it("wraps backward Shift+Tab from the first control to the last", () => {
    expect(getModalTabTarget(0, 4, true)).toBe("last");
  });

  it("returns focus to the modal when focus has escaped", () => {
    expect(getModalTabTarget(-1, 4, false)).toBe("first");
    expect(getModalTabTarget(4, 4, true)).toBe("last");
  });

  it("does not interrupt Tab movement inside the modal", () => {
    expect(getModalTabTarget(1, 4, false)).toBeNull();
    expect(getModalTabTarget(2, 4, true)).toBeNull();
  });

  it("handles a modal without focusable controls", () => {
    expect(getModalTabTarget(-1, 0, false)).toBeNull();
  });
});
