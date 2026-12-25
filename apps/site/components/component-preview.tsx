"use client";

import { useState } from "react";
import { ErrorBoundary, Loading, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@fabrials/ui";
import { CodeBlock } from "@/components/code-block";
import { ComponentDemo } from "@/components/demos";

/** A component's preview and, under its second tab, the code that makes it. */
export function ComponentPreview({ slug, source, code, file }: { slug: string; source: string; code: string; file?: string }) {
  const [loading, setLoading] = useState(false);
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
                <ComponentDemo slug={slug} source={source} />
              </ErrorBoundary>
            </div>
          </Loading>
        </div>
      </TabsContent>
      <TabsContent value="code" className="docs-preview-code">
        <CodeBlock code={code} title={file} />
      </TabsContent>
    </Tabs>
  );
}
