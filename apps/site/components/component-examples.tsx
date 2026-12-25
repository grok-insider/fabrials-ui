"use client";

import { ErrorBoundary } from "@fabrials/ui";
import { CodeBlock } from "@/components/code-block";
import { exampleSets } from "@/components/examples";
import { Prose } from "@/components/examples/prose";

/** One section for each way of using a component: what it is for, the live demo, and the code that makes it. */
export function ComponentExamples({ slug }: { slug: string }) {
  const Examples = exampleSets[slug];
  return (
    Examples && (
      <Examples>
        {({ examples }) =>
          examples.map((example) => (
            <section className="docs-example" aria-labelledby={`example-${example.id}`} key={example.id}>
              <h3 className="docs-heading" id={`example-${example.id}`}>
                <a href={`#example-${example.id}`}>{example.title}</a>
              </h3>
              <p>
                <Prose text={example.description} />
              </p>
              <div className="docs-stage" data-align={example.align}>
                <ErrorBoundary>{example.render()}</ErrorBoundary>
              </div>
              <CodeBlock code={example.code} />
            </section>
          ))
        }
      </Examples>
    )
  );
}
