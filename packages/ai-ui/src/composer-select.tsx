"use client";

import type { ComponentProps, ReactNode } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useLabels,
} from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { ComposerButton, type ComposerButtonProps } from "./composer";

export type ComposerOption = {
  value: string;
  label: string;
  /** A second line under the label: what choosing it does ("Deeper reasoning, slower"). */
  hint?: string;
  icon?: ReactNode;
};

export type ComposerSelectLabels = {
  /** The key's name, from what is being picked and its value: "Reasoning effort: High". */
  name: (label: string, value: string) => string;
};

export type ComposerSelectProps = Omit<
  ComponentProps<typeof SelectTrigger>,
  "aria-label" | "children" | "defaultValue" | "name" | "render" | "size" | "value"
> & {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly ComposerOption[];
  /** What is being picked, in words: "Reasoning effort". */
  label: string;
  /** The mark before the value, on the key and in every option that has none of its own. */
  icon?: ReactNode;
  /** The value that is usual. Away from it the key is filled, as a toggle that is on. Default: the first option. */
  defaultValue?: string;
  /** Open on first paint, with no one having pressed it. */
  defaultOpen?: boolean;
  /** How the value reads on the key. Default: the option's label. */
  formatValue?: (option: ComposerOption) => string;
  labels?: Partial<ComposerSelectLabels>;
  /** The name of the value in a form. */
  name?: string;
};

const LABELS: ComposerSelectLabels = { name: (label, value) => `${label}: ${value}` };

/**
 * Picks one of a few for the next message: a model, a reasoning effort, a mode. It looks like the keys beside it and opens a list. Its
 * name, and what a pointer reads over it, say what is picked and its value. In a narrow composer the value folds away and the mark stays.
 */
export function ComposerSelect({
  value,
  onValueChange,
  options,
  label,
  icon,
  defaultValue = options[0]?.value,
  defaultOpen = false,
  disabled = false,
  formatValue,
  labels: ownLabels,
  name,
  className,
  ...props
}: ComposerSelectProps) {
  const labels = useLabels("composerSelect", LABELS, ownLabels);
  const chosen = options.find((option) => option.value === value);
  const said = chosen ? (formatValue?.(chosen) ?? chosen.label) : value;
  const named = labels.name(label, said);
  return (
    <Select
      defaultOpen={defaultOpen}
      disabled={disabled}
      name={name}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
      value={value}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <SelectTrigger
              {...props}
              aria-label={named}
              className={classes("fui-composer-pill", "fui-composer-select", className)}
              data-state={value === defaultValue ? "off" : "on"}
              render={<Button variant="ghost" />}
              size="sm"
            >
              {chosen?.icon ?? icon}
              <span className="fui-composer-select-value" dir="auto">
                {said}
              </span>
            </SelectTrigger>
          }
        />
        <TooltipContent>{named}</TooltipContent>
      </Tooltip>
      <SelectContent align="start" className="fui-composer-select-menu">
        {options.map((option) => {
          const mark = option.icon ?? icon;
          return (
            <SelectItem className="fui-composer-option" key={option.value} value={option.value}>
              {mark ? <span className="fui-composer-option-icon">{mark}</span> : null}
              <span className="fui-composer-option-text">
                <span className="fui-composer-option-label">{option.label}</span>
                {option.hint ? <span className="fui-composer-option-hint">{option.hint}</span> : null}
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

export type ComposerMenuProps = Omit<ComposerButtonProps, "tooltip"> & {
  /** Words beside the mark. Without them the key is the mark alone, as a "More" key is. */
  text?: ReactNode;
  /** The menu's own name, when the key's is not enough: "More controls". */
  menuLabel?: string;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  /** Menu items: `DropdownMenuItem`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioItem`, separators and labels. */
  children: ReactNode;
};

/** The same key, opening a menu: checkbox and radio items for settings that stay, plain items for what happens once. */
export function ComposerMenu({ label, text, menuLabel, align = "start", side = "top", children, className, ...props }: ComposerMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ComposerButton {...props} className={classes("fui-composer-menu", className)} label={label} tooltip={text ? undefined : label}>
            {text}
          </ComposerButton>
        }
      />
      <DropdownMenuContent align={align} aria-label={menuLabel} side={side}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
