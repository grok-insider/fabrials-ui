"use client";

import { useState } from "react";
import { ErrorBoundary, Loading, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@fabrials/ui";
import { ComponentDemo } from "@/components/demos";
import { CodeBlock } from "@/components/code-block";
import { exampleSets } from "@/components/examples";

/**
 * A component's preview and, under its second tab, the code that makes it: the preview of an example set brings its own code,
 * every other preview the code the server read from its demo (lib/demo-code.generated.ts).
 */
export function ComponentPreview({ slug, code, codeTitle }: { slug: string; code: string; codeTitle: string }) {
  const [loading, setLoading] = useState(false);
  const set = exampleSets[slug];
  return (
    <Tabs defaultValue="preview" className="docs-preview">
      <TabsList variant="segmented" aria-label="Example view">
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="code">Code</TabsTrigger>
      </TabsList>
      <TabsContent value="preview" className="docs-preview-panel">
        <label className="docs-loading-toggle">
          Loading state
          <Switch checked={loading} onCheckedChange={setLoading} />
        </label>
        <div className="docs-stage docs-preview-stage">
          <Loading when={loading} label="Loading the example">
            <div className="fui-preview">
              <ErrorBoundary resetKey={slug}>
                <ComponentDemo slug={slug} />
              </ErrorBoundary>
            </div>
          </Loading>
        </div>
      </TabsContent>
      <TabsContent value="code" className="docs-preview-code">
        <CodeBlock code={set?.preview && set.previewCode ? set.previewCode : code} label={codeTitle} language="tsx" />
      </TabsContent>
    </Tabs>
  );
}
