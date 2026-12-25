"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { ChevronDown } from "lucide-react";
import { createElement, type CSSProperties } from "react";
import type { HeadingLevel } from "./page-header";
import { classes, instantOnKey, type StyledProps } from "./shared";

/** Titles that open their text in place, one at a time unless `multiple`. A stack of independent tools is one `Disclosure` per tool. */
export function Accordion({ className, onClickCapture, ...props }: StyledProps<BaseAccordion.Root.Props>) {
  return <BaseAccordion.Root data-slot="accordion" className={classes("fui-accordion", className)} onClickCapture={instantOnKey(onClickCapture)} {...props} />;
}

export function AccordionItem({ className, ...props }: StyledProps<BaseAccordion.Item.Props>) {
  return <BaseAccordion.Item data-slot="accordion-item" className={classes("fui-accordion-item", className)} {...props} />;
}

export type AccordionTriggerProps = StyledProps<BaseAccordion.Trigger.Props> & {
  /** The level of the heading around the trigger. Default 3. */
  headingLevel?: HeadingLevel;
};

export function AccordionTrigger({ className, children, headingLevel = 3, ...props }: AccordionTriggerProps) {
  return (
    <BaseAccordion.Header className="fui-accordion-header" render={createElement(`h${headingLevel}`)}>
      <BaseAccordion.Trigger data-slot="accordion-trigger" className={classes("fui-accordion-trigger", className)} {...props}>
        {children}
        <ChevronDown aria-hidden className="fui-disclosure-chevron" />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

/** `className` and `style` go on an element inside the panel, so its padding and its edges open with the rest. */
export function AccordionContent({
  className,
  style,
  children,
  ...props
}: Omit<StyledProps<BaseAccordion.Panel.Props>, "style"> & { style?: CSSProperties }) {
  return (
    <BaseAccordion.Panel data-slot="accordion-content" className="fui-collapsible-panel fui-accordion-panel" {...props}>
      <div className={classes("fui-accordion-content", className)} style={style}>
        {children}
      </div>
    </BaseAccordion.Panel>
  );
}
