"use client";
import { useState } from "react";
import {
  Badge,
  CodePanel,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
  ListBox,
  SearchInput,
} from "@fabrials/ui";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import type { ToolDefinition } from "@/registry/mcp/types";
import { cn } from "@/lib/utils";

const titleOf = ({ title, name }: ToolDefinition) => title ?? <code className="font-mono text-[0.92em]">{name}</code>;

/** The tools of a server: search them, and go through them with the arrows. */
export function ToolCatalog({
  tools,
  selected,
  onSelect,
  className,
}: {
  tools: ToolDefinition[];
  selected?: string;
  onSelect: (tool: ToolDefinition) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const shown = tools.filter((tool) => `${tool.name} ${tool.title ?? ""} ${tool.description ?? ""}`.toLowerCase().includes(words));
  return (
    <div className={cn("grid content-start gap-3", className)}>
      <SearchInput aria-label="Search tools" placeholder="Search tools" value={query} onValueChange={setQuery} />
      <ListBox
        aria-label="Tools"
        className="rounded-plate bg-card"
        items={shown}
        getKey={(tool) => tool.name}
        getTextValue={(tool) => tool.title ?? tool.name}
        selected={selected ? [selected] : []}
        onSelectedChange={([name]) => {
          const tool = tools.find((item) => item.name === name);
          if (tool) onSelect(tool);
        }}
        empty={<p className="m-0 text-sm text-muted-foreground">No matching tools.</p>}
        renderItem={(tool) => (
          <>
            <ItemContent>
              <ItemTitle>{titleOf(tool)}</ItemTitle>
              {tool.description && <ItemDescription>{tool.description}</ItemDescription>}
              {tool.title && <code className="font-mono text-xs text-muted-foreground">{tool.name}</code>}
            </ItemContent>
            {tool.annotations?.readOnlyHint && (
              <ItemActions>
                <Badge>Read-only</Badge>
              </ItemActions>
            )}
          </>
        )}
      />
    </div>
  );
}

/** One tool: what it does, a form for its arguments and the schema behind it. What it says of itself is the server's word. */
export function ToolDetail({
  tool,
  onRun,
  disabled,
}: {
  tool: ToolDefinition;
  onRun: (args: Record<string, unknown>) => unknown | Promise<unknown>;
  disabled?: boolean;
}) {
  return (
    <section className="grid gap-4" aria-label={tool.title ?? tool.name}>
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-semibold">{titleOf(tool)}</h3>
          {tool.annotations?.readOnlyHint && <Badge>Read-only</Badge>}
        </div>
        {tool.title && <code className="font-mono text-xs text-muted-foreground">{tool.name}</code>}
        {tool.description && <p className="m-0 text-sm text-muted-foreground">{tool.description}</p>}
      </header>
      <ArgumentsForm key={tool.name} schema={tool.inputSchema} onSubmit={onRun} disabled={disabled} />
      <Disclosure>
        <DisclosureSummary size="sm">Input schema</DisclosureSummary>
        <DisclosurePanel>
          <CodePanel
            bare
            language="json"
            code={JSON.stringify(tool.inputSchema, null, 2)}
            className="bg-[var(--fui-surface-inset)] [&>pre]:max-h-64"
          />
        </DisclosurePanel>
      </Disclosure>
    </section>
  );
}
