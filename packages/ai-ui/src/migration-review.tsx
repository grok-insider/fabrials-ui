"use client";

import type { ComponentProps } from "react";
import { Item, ItemGroup, ItemTitle } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import type { MigrationReview } from "./contracts";
import { migrationReviewLabels, type MigrationReviewLabels, type SomeOf } from "./accounts-labels";
import { Fact, useWords } from "./accounts-parts";

/** What a transfer will do, to be read before it is approved: from where to where, and what happens to each account. */
export function MigrationReviewDetails({
  review,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: Omit<ComponentProps<"section">, "children"> & {
  review: MigrationReview;
  labels?: SomeOf<MigrationReviewLabels>;
}) {
  const text = useWords("migrationReview", migrationReviewLabels, labels);
  return (
    <section {...props} aria-label={ariaLabel ?? text.region} className={classes("fb-form", className)}>
      <dl className="fb-facts">
        <Fact term={text.from}>
          <code className="fb-mono">{review.sourceEnvironment}</code>
        </Fact>
        <Fact term={text.to}>
          <code className="fb-mono">{review.destinationEnvironment}</code>
        </Fact>
      </dl>
      <ItemGroup bordered>
        {review.items.map(({ sourceId, provider, targetAlias, action }) => (
          <Item className="fb-entry" key={sourceId}>
            <ItemTitle>{text.transfer(sourceId, `${provider}/${targetAlias}`)}</ItemTitle>
            <p className="fb-muted">{action === "copyApiKey" ? text.copyApiKey : text.authorizeOAuth}</p>
          </Item>
        ))}
      </ItemGroup>
      <p className="fb-muted">{text.note}</p>
    </section>
  );
}
