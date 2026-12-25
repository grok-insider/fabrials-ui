// What a chart works out before it draws: pure, so it is tested without a page.

const NONE: ReadonlySet<string> = new Set();

/**
 * The series that are off the chart after a press on `key` in its legend. A press leaves that series alone, and brings them all
 * back when it was alone. With `one` it takes just that series off or puts it back. A chart is never left with nothing on it.
 */
export function pressSeries(hidden: ReadonlySet<string>, keys: readonly string[], key: string, one: boolean): ReadonlySet<string> {
  const next = new Set(one ? hidden : keys);
  if (!next.delete(key)) next.add(key);
  const same = !one && keys.every((other) => hidden.has(other) === next.has(other));
  return same || keys.every((other) => next.has(other)) ? NONE : next;
}
