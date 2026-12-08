export type SwipeIntent = "pending" | "vertical" | "horizontal";

export function swipeIntent(x: number, y: number): SwipeIntent {
  if (Math.max(Math.abs(x), Math.abs(y)) < 12) return "pending";
  if (Math.abs(y) >= Math.abs(x)) return "vertical";
  return Math.abs(x) > Math.abs(y) * 1.5 ? "horizontal" : "pending";
}

export function swipeAction(x: number, y: number, width: number): "save" | "next" | null {
  if (width <= 0 || Math.abs(x) < Math.max(72, width * 0.22) || swipeIntent(x, y) !== "horizontal") return null;
  return x < 0 ? "save" : "next";
}
