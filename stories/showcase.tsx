import type { ReactNode } from "react";
import { CodePanel, PageHeader, SectionHeader } from "@fabrials/ui";
import type { ExampleSet } from "../apps/site/components/examples/types";

/** Plain text where `backticks` mark code. */
const prose = (text: string) => text.split("`").map((part, index) => (index % 2 ? <code className="fui-code" key={index}>{part}</code> : part));

/**
 * One sample of a component's page: its words, the live demo under them, and beside both the code that makes it. Without code the demo
 * stands beside its words.
 */
export function Sample({ title, description, code, children }: { title?: string; description?: string; code?: string; children: ReactNode }) {
  return (
    <section aria-label={title ?? "In context"} className="sb-sample" data-code={code ? "" : undefined}>
      {title ? <SectionHeader title={title} description={description && prose(description)} /> : null}
      <div className="sb-demo">{children}</div>
      {code ? <CodePanel bare code={code} language="tsx" /> : null}
    </section>
  );
}

/** A page of samples: what the piece is, then each sample under a hairline. */
export function SamplePage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="sb-showcase">
      <PageHeader title={title} description={description} />
      {children}
    </main>
  );
}

/**
 * A component's page in Storybook: the component in context, then one sample per way of using it. The examples are the ones
 * ui.fabrials.com shows, from apps/site/components/examples.
 */
export function Showcase({ title, description, set }: { title: string; description: string; set: ExampleSet }) {
  return (
    <SamplePage description={description} title={title}>
      {set.preview ? <Sample code={set.previewCode}>{set.preview()}</Sample> : null}
      {set.examples.map((example) => (
        <Sample code={example.code} description={example.description} key={example.id} title={example.title}>
          {example.render()}
        </Sample>
      ))}
    </SamplePage>
  );
}
