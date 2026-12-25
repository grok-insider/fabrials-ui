// A critically damped spring: it goes to its target without passing it, and takes a new target with the speed it had. Pure. The
// browser plays its frames, so nothing of ours runs while it moves and nothing at all runs at rest. Origin: the pill of Timbre
// (Fabrials), whose words open their room with it.

/** How long a move takes to feel done, in ms. */
const RESPONSE_MS = 200;
const OMEGA = (2 * Math.PI) / RESPONSE_MS;

/** The time from one frame of `springFrames` to the next. */
export const SPRING_FRAME_MS = 1000 / 60;

/** A move: where it leaves from, where it goes, and how fast it leaves, in units per ms. */
export type Spring = { from: number; to: number; velocity: number };

/** Where it is `elapsedMs` after it left, and how fast it goes. */
export function springAt({ from, to, velocity }: Spring, elapsedMs: number): { value: number; velocity: number } {
  const away = from - to;
  const push = velocity + OMEGA * away;
  const left = Math.exp(-OMEGA * elapsedMs);
  const now = away + push * elapsedMs;
  return { value: to + now * left, velocity: (push - OMEGA * now) * left };
}

/** The move to a new target from where `last` is `elapsedMs` after it left. */
export function springTo(last: Spring, elapsedMs: number, to: number): Spring {
  const { value, velocity } = springAt(last, elapsedMs);
  const side = Math.sign(to - value);
  // Any faster and it would pass the target before it stops.
  return { from: value, to, velocity: side * Math.min(side * velocity, OMEGA * Math.abs(to - value)) };
}

/** Its values, a frame apart, from where it leaves until it rests: what `element.animate` plays. */
export function springFrames(spring: Spring): number[] {
  const frames = [spring.from];
  for (;;) {
    const { value, velocity } = springAt(spring, frames.length * SPRING_FRAME_MS);
    if (Math.abs(value - spring.to) < 0.1 && Math.abs(velocity) * SPRING_FRAME_MS < 0.1) return [...frames, spring.to];
    frames.push(value);
  }
}
