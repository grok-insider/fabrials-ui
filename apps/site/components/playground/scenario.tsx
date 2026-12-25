"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { RotateCcw } from "lucide-react";
import { Button, PageHeader } from "@fabrials/ui";
import "./playground.css";

const MCPDashboard = dynamic(() => import("@/registry/components/mcp-dashboard").then((module) => module.MCPDashboard));

// Each scenario loads its own code: the MCP client and the shopping demo are of no use to somebody who tries the settings.
const demos: Record<string, ComponentType<{ playground: true }>> = {
  "agent-workbench": dynamic(() => import("./showcase-demos").then((module) => module.AgentWorkbenchDemo)),
  settings: dynamic(() => import("./settings").then((module) => module.SettingsDemo)),
  comparison: dynamic(() => import("@/components/coffee-demo").then((module) => module.CoffeeDemo)),
  explorer: dynamic(() => import("./explorer").then((module) => module.ExplorerDemo)),
  reservation: dynamic(() => import("./reservation").then((module) => module.BookingDemo)),
  console: () => <MCPDashboard defaultEndpoint="/api/demo/mcp" />,
  travel: dynamic(() => import("./travel").then((module) => module.TravelExample)),
  support: dynamic(() => import("./support").then((module) => module.SupportExample)),
  onboarding: dynamic(() => import("./onboarding").then((module) => module.OnboardingExample)),
};

/** A scenario of the playground, and the button that starts it again from nothing. */
export function Scenario({ slug, title, description }: { slug: string; title: string; description: string }) {
  const [run, setRun] = useState(0);
  const router = useRouter();
  const Demo = demos[slug]!;

  // Until 0.14 the scenarios shared one address, each after its own #, and the settings were the instrument lab.
  useEffect(() => {
    const asked = window.location.hash.slice(1).replace("instrument-lab", "settings");
    if (asked !== slug && Object.hasOwn(demos, asked)) router.replace(`/playground/${asked}`);
  }, [router, slug]);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button variant="outline" size="sm" onClick={() => setRun(run + 1)}>
            <RotateCcw aria-hidden /> Start over
          </Button>
        }
      />
      <h2 className="fui-sr-only">Demo</h2>
      <Demo key={run} playground />
    </>
  );
}
