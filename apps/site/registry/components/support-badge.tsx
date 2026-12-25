import type { ComponentProps } from "react";
import { Alert, AlertDescription, StatusDot } from "@fabrials/ui";
import type { Support } from "@/registry/mcp/types";

const STATES: Record<Support, ComponentProps<typeof StatusDot>> = {
  checking: { label: "Checking the browser", hollow: true },
  native: { label: "WebMCP available", tone: "success" },
  legacy: { label: "WebMCP available, through its older API", tone: "success" },
  unsupported: { label: "No WebMCP in this browser", hollow: true },
};

/** Whether an agent in this browser can reach the tools of the page. Without it a person does everything by hand, so it is no warning. */
export function SupportBadge({ support, error }: { support: Support; error?: string }) {
  return (
    <div className="grid justify-items-start gap-2">
      <StatusDot role="status" className="text-xs" {...STATES[support]} />
      {error && (
        <Alert tone="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
