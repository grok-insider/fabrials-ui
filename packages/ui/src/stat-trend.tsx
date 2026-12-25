"use client";

import { useLabels } from "./labels";

export type StatLabels = { up: string; down: string };

const LABELS: StatLabels = { up: "Up", down: "Down" };

/** Which way a figure went, for who hears it instead of seeing the arrow. Apart from `Stat`, which a server renders. */
export function StatTrend({ trend, labels }: { trend: keyof StatLabels; labels?: Partial<StatLabels> }) {
  return <span className="fui-sr-only">{useLabels("stat", LABELS, labels)[trend]} </span>;
}
