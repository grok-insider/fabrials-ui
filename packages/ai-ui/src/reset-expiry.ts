import type { Observation, ResetCredit, ResetInventory } from "./contracts";

const DAY = 86_400_000;
const MAX_OBSERVATION_AGE = 15 * 60_000;

export function validTimestamp(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(new Date(value).getTime());
}

/** Whether a credit can be used already. One that starts later is not counted yet. */
const started = ({ validFromMs }: ResetCredit, now: number) => validFromMs === null || (validTimestamp(validFromMs) && validFromMs <= now);

/** When the first of the credits runs out. Without a clock it is the earliest date there is, so that its line has its place from the start. */
export function soonestExpiry(inventory: ResetInventory | null, now: number | null): number | null {
  if (!inventory || inventory.available <= 0) return null;
  let soonest: number | null = null;
  for (const credit of inventory.credits) {
    const expiry = credit.expiresAtMs;
    if (!validTimestamp(expiry) || (now !== null && (expiry <= now || !started(credit, now)))) continue;
    if (soonest === null || expiry < soonest) soonest = expiry;
  }
  return soonest;
}

/** How many credits run out in a day and how many have run out since the reading. An old reading says neither. */
export function resetExpirySummary(observation: Observation<ResetInventory>, now: number) {
  const observed = observation.observedAtMs;
  const inventory = observation.value;
  const stale =
    observation.availability !== "available" ||
    observation.freshness !== "fresh" ||
    !validTimestamp(observed) ||
    now - observed > MAX_OBSERVATION_AGE ||
    observed - now > 60_000;
  let expiring = 0;
  let expired = 0;
  if (!stale && inventory && inventory.available > 0) {
    for (const credit of inventory.credits) {
      if (!validTimestamp(credit.expiresAtMs) || !started(credit, now)) continue;
      if (credit.expiresAtMs <= now) expired += 1;
      else if (credit.expiresAtMs - now <= DAY) expiring += 1;
    }
    expiring = Math.min(expiring, inventory.available);
  }
  return { stale, expiring, expired };
}
