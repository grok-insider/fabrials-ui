// Where the arrow keys take the focus in the on-screen keyboard: by what is on screen, not by the order of the markup, so a row that folds
// or a key twice as wide still finds the key under the finger. No DOM: the boxes are the rectangles the component read.

export type KeyBox = { x: number; y: number; width: number; height: number };

export type KeyDirection = "previous" | "next" | "up" | "down" | "home" | "end";

/**
 * The index of the key an arrow leads to, or -1 when it leads nowhere. `previous` and `next` follow the reading order (the caller says
 * which arrow is which in a right-to-left page), `home` and `end` stay in the row, and up and down take, of the nearest row that way, the
 * key closest to the one they leave.
 */
export function neighbourKey(boxes: KeyBox[], index: number, direction: KeyDirection): number {
  const from = boxes[index];
  if (!from) return -1;
  if (direction === "previous") return index - 1;
  if (direction === "next") return index + 1 < boxes.length ? index + 1 : -1;
  const keys = boxes.map((box, at) => ({
    at,
    // In whole pixels: a row half a key aside puts two keys equally far, and then the first of them is meant, whatever the rounding.
    across: Math.round(Math.abs(box.x + box.width / 2 - from.x - from.width / 2)),
    below: box.y + box.height / 2 - from.y - from.height / 2,
  }));
  // Two keys share a row while their middles are less than half a key apart.
  const half = from.height / 2;
  if (direction === "home" || direction === "end") {
    const row = keys.filter(({ below }) => Math.abs(below) < half);
    const last = row.at(direction === "home" ? 0 : -1)!.at;
    return last === index ? -1 : last;
  }
  const way = direction === "down" ? 1 : -1;
  const ahead = keys.filter(({ below }) => below * way > half);
  const nearest = Math.min(...ahead.map(({ below }) => below * way));
  const [closest] = ahead.filter(({ below }) => below * way - nearest < half).sort((a, b) => a.across - b.across);
  return closest?.at ?? -1;
}
