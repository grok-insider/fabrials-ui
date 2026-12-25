"use client";
// What the pieces of the accounts and usage family share.

import { useMemo } from "react";
import { useLabels, type FabrialsLabels } from "@fabrials/ui";
import { withWords, type AccountsLabels, type SomeOf } from "./accounts-labels";

const NONE: NonNullable<FabrialsLabels["accounts"]> = {};

/** The words of a piece: its defaults, under what a `LabelsProvider` says of it (scope `accounts`), under its own `labels`. */
export function useWords<Piece extends keyof AccountsLabels>(
  piece: Piece,
  defaults: AccountsLabels[Piece],
  own?: SomeOf<AccountsLabels[Piece]>,
): AccountsLabels[Piece] {
  const provided = useLabels("accounts", NONE)[piece] as SomeOf<AccountsLabels[Piece]> | undefined;
  return useMemo(() => withWords(withWords(defaults, provided), own), [defaults, provided, own]);
}
