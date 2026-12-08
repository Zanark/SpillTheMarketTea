import { describe, expect, it } from "vitest";
import { swipeAction, swipeIntent } from "../../lib/swipe";

describe("reading gesture intent", () => {
  it("keeps jitter and ambiguous diagonals undecided and yields vertical reading", () => {
    expect(swipeIntent(9, 8)).toBe("pending");
    expect(swipeIntent(30, 25)).toBe("pending");
    expect(swipeIntent(18, 60)).toBe("vertical");
    expect(swipeIntent(60, 18)).toBe("horizontal");
  });
  it("uses the owner's right-next and left-save directions after deliberate travel", () => {
    expect(swipeAction(100, 8, 390)).toBe("next");
    expect(swipeAction(-100, 8, 390)).toBe("save");
    expect(swipeAction(85, 8, 390)).toBeNull();
    expect(swipeAction(150, 8, 800)).toBeNull();
    expect(swipeAction(-200, 8, 800)).toBe("save");
  });
  it("never commits a short flick, vertical/diagonal release or unmeasurable surface", () => {
    expect(swipeAction(71, 0, 250)).toBeNull();
    expect(swipeAction(100, 200, 390)).toBeNull();
    expect(swipeAction(100, 80, 390)).toBeNull();
    expect(swipeAction(200, 0, 0)).toBeNull();
  });
});
