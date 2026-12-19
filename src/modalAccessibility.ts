export type ModalTabTarget = "first" | "last";

export function getModalTabTarget(
  activeIndex: number,
  focusableCount: number,
  backwards: boolean,
): ModalTabTarget | null {
  if (!Number.isInteger(focusableCount) || focusableCount <= 0) return null;
  if (backwards && (activeIndex <= 0 || activeIndex >= focusableCount)) return "last";
  if (!backwards && (activeIndex < 0 || activeIndex >= focusableCount - 1)) return "first";
  return null;
}
