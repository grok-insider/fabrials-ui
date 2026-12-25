"use client";
import { useState } from "react";
import { Card, Tabs, TabsContent, TabsList, TabsTrigger } from "@fabrials/ui";
import { MCPProvider, useMCPClient } from "@/registry/mcp/provider";
import type { JsonSchema } from "@/registry/mcp/types";
import { ConnectionPanel } from "@/registry/components/connection-panel";
import { ToolCatalog, ToolDetail } from "@/registry/components/tool-catalog";
import { ExecutionLog } from "@/registry/components/execution-log";
import { ElicitationDialog } from "@/registry/components/elicitation-dialog";
import { PromptCatalog, ResourceExplorer } from "@/registry/components/resource-explorer";

/** The console without a connection of its own, for inside an `MCPProvider` the rest of the page shares. */
export function MCPDashboardContent({ defaultEndpoint }: { defaultEndpoint?: string }) {
  const mcp = useMCPClient();
  const [selected, setSelected] = useState("");
  const tools = mcp.tools.map((tool) => ({ ...tool, inputSchema: tool.inputSchema as JsonSchema }));
  const tool = tools.find(({ name }) => name === selected) ?? tools[0];
  const tabs = [
    { value: "tools", label: "Tools", count: tools.length },
    { value: "resources", label: "Resources", count: mcp.resources.length + mcp.templates.length },
    { value: "prompts", label: "Prompts", count: mcp.prompts.length },
  ];
  return (
    <div className="@container grid gap-6">
      <ConnectionPanel
        status={mcp.status}
        error={mcp.error}
        protocol={mcp.protocol}
        onConnect={mcp.connect}
        onDisconnect={mcp.disconnect}
        defaultEndpoint={defaultEndpoint}
      />
      {mcp.status === "connected" && (
        <Tabs defaultValue="tools">
          <TabsList>
            {tabs.map(({ value, label, count }) => (
              <TabsTrigger key={value} value={value}>
                {label} <span className="font-normal text-muted-foreground">{count}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="tools">
            {tool ? (
              <div className="grid items-start gap-4 @3xl:grid-cols-[2fr_3fr]">
                <ToolCatalog tools={tools} selected={tool.name} onSelect={({ name }) => setSelected(name)} />
                <div className="grid gap-4">
                  <Card>
                    <ToolDetail key={tool.name} tool={tool} onRun={(args) => mcp.run(tool.name, args)} />
                  </Card>
                  <Card>
                    <ExecutionLog executions={mcp.executions} onCancel={mcp.cancel} onClear={mcp.clearHistory} />
                  </Card>
                </div>
              </div>
            ) : (
              <p className="m-0 text-sm text-muted-foreground">This server has no tools.</p>
            )}
          </TabsContent>
          <TabsContent value="resources">
            <ResourceExplorer resources={mcp.resources} templates={mcp.templates} onRead={mcp.readResource} />
          </TabsContent>
          <TabsContent value="prompts">
            <PromptCatalog prompts={mcp.prompts} onGet={mcp.getPrompt} />
          </TabsContent>
        </Tabs>
      )}
      <ElicitationDialog request={mcp.elicitations[0]} />
    </div>
  );
}

/** A console for any MCP server: connect, look at what it offers, run a tool and read what comes back. */
export function MCPDashboard(props: { defaultEndpoint?: string }) {
  return (
    <MCPProvider>
      <MCPDashboardContent {...props} />
    </MCPProvider>
  );
}
