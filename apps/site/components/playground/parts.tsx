"use client";

import type { ReactNode } from "react";
import {
  Button,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  Field,
  StatePanel,
  ToggleGroup,
  ToggleGroupItem,
  formatMoney,
} from "@fabrials/ui";

/** Whole euros: "€1,290". */
export const euros = (value: number) => formatMoney(value, { currency: "EUR", digits: 0 });

/** What is about to be done, or what is known: a name and its value on each line. */
export function Facts({ facts }: { facts: Record<string, ReactNode> }) {
  return (
    <DescriptionList layout="auto">
      {Object.entries(facts).map(([term, details]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionDetails>{details}</DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}

/** One of a few. An item that is pressed again stays: there is always one. */
export function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <ToggleGroup value={[value]} onValueChange={([next]) => next && onChange(next)}>
        {options.map((option) => (
          <ToggleGroupItem key={option} value={option}>
            {option}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

const focus = (element: HTMLElement | null) => element?.focus();

/** The end of a form, in its place: it takes the focus of the key that was there, and leads back in. */
export function Done({
  action = "Change it",
  onAction,
  ...words
}: {
  title: string;
  description: string;
  action?: string;
  onAction: () => void;
}) {
  return (
    <StatePanel
      ref={focus}
      tabIndex={-1}
      className="outline-none"
      state="success"
      headingLevel={3}
      actions={
        <Button variant="outline" onClick={onAction}>
          {action}
        </Button>
      }
      {...words}
    />
  );
}
