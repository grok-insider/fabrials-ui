import { expect, test } from "bun:test";
import { resetExpirySummary, soonestExpiry } from "../src/reset-expiry";

const now = 1_800_000_000_000;
const hour = 3_600_000;
function observation(credits, overrides = {}) {
  return { availability: "available", freshness: "fresh", observedAtMs: now,
    source: "fixture", error: null,
    value: {available: credits.length, detailsComplete: true, credits}, ...overrides };
}
const credit = (expiresAtMs, validFromMs = null) => ({expiresAtMs, validFromMs});
test("reports only currently valid credits expiring in the next day", () => {
  const summary = resetExpirySummary(observation([
    credit(now + hour), credit(now + 24 * hour), credit(now + 25 * hour),
    credit(now + hour, now + 1000), credit(null), credit(now),
  ]), now);
  expect(summary).toEqual({stale:false,expiring:2,expired:1});
});
test("suppresses alerts for stale, unavailable or untrusted observation times", () => {
  for (const overrides of [{freshness:"stale"}, {availability:"unavailable"},
    {observedAtMs:null}, {observedAtMs:now - 900001}, {observedAtMs:now + 60001}]) {
    expect(resetExpirySummary(observation([credit(now + hour)], overrides), now)).toEqual({stale:true,expiring:0,expired:0});
  }
});
test("does not invent alerts from count-only, zero or invalid date inventories", () => {
  expect(resetExpirySummary(observation([]), now).expiring).toBe(0);
  expect(resetExpirySummary(observation([credit(Infinity), credit(9e18)]), now).expiring).toBe(0);
  const empty = observation([credit(now + hour)]); empty.value.available = 0;
  expect(resetExpirySummary(empty, now).expiring).toBe(0);
  const more = observation([credit(now + hour), credit(now + 2 * hour)]); more.value.available = 1;
  expect(resetExpirySummary(more, now).expiring).toBe(1);
});
test("the next expiry is the first of the credits that can be used and have not run out", () => {
  const inventory = observation([credit(now + 4 * hour), credit(now + 2 * hour),
    credit(now - hour), credit(now + 500, now + 1000), credit(null), credit(Infinity)]).value;
  expect(soonestExpiry(inventory, now)).toBe(now + 2 * hour);
  // Without a clock it is the earliest date there is, which keeps the place of the line.
  expect(soonestExpiry(inventory, null)).toBe(now - hour);
  expect(soonestExpiry(observation([credit(null)]).value, now)).toBe(null);
  expect(soonestExpiry(null, now)).toBe(null);
  inventory.available = 0;
  expect(soonestExpiry(inventory, now)).toBe(null);
});
