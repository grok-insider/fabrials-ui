"use client";
import { useRef, type ComponentProps } from "react";
import {
  Alert,
  AlertDescription,
  Button,
  CodePanel,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  Progress,
  StatusDot,
} from "@fabrials/ui";
import { ResultView } from "@/registry/components/result-view";
import type { Execution } from "@/registry/mcp/types";

const STATES: Record<Execution["status"], ComponentProps<typeof StatusDot>> = {
  running: { label: "Running", pulse: true },
  success: { label: "Done", tone: "success" },
  error: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", hollow: true },
};

const SOURCES: Record<Execution["source"], string> = { human: "You", agent: "Agent", simulator: "Simulator" };

const PART = "m-0 mb-1.5 text-xs font-normal text-muted-foreground";

/** The calls of a session, newest first, and the newest one open: what was asked, how it goes and what came back. */
export function ExecutionLog({
  executions,
  onCancel,
  onClear,
  sourceLabels,
}: {
  executions: Execution[];
  onCancel?: (id: string) => void;
  onClear?: () => void;
  /** Who made each call, in the reader's words. */
  sourceLabels?: Partial<Record<Execution["source"], string>>;
}) {
  const log = useRef<HTMLElement>(null);
  const latest = executions[0];
  return (
    <section ref={log} tabIndex={-1} aria-label="Activity" className="outline-none">
      <header className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold">
          Activity {latest && <span className="font-normal text-muted-foreground">{executions.length}</span>}
        </h3>
        {onClear && latest && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClear();
              // The key goes with the calls, and the focus must not go with it.
              log.current?.focus();
            }}
          >
            Clear history
          </Button>
        )}
      </header>
      <p role="status" className="sr-only">
        {latest && `${latest.name}: ${STATES[latest.status].label}`}
      </p>
      {!latest && <p className="m-0 text-sm text-muted-foreground">Nothing has run yet.</p>}
      {executions.map((execution, index) => (
        <Disclosure key={execution.id} open={index === 0} className="border-t border-separator first-of-type:border-t-0">
          <DisclosureSummary
            className="[&>span:first-child]:grow"
            count={<StatusDot {...STATES[execution.status]} className="text-xs" />}
          >
            <code className="font-mono text-[13px]">{execution.name}</code>
            <span className="block text-xs font-normal text-muted-foreground">{sourceLabels?.[execution.source] ?? SOURCES[execution.source]}</span>
          </DisclosureSummary>
          <DisclosurePanel className="grid gap-4">
            {execution.status === "running" && (
              <div className="flex items-end justify-between gap-4">
                {execution.progress?.total ? (
                  <Progress
                    className="grow"
                    label={execution.progress.message ?? "Progress"}
                    value={execution.progress.progress}
                    max={execution.progress.total}
                  />
                ) : (
                  <p className="m-0 text-sm">{execution.progress?.message ?? "Waiting for an answer."}</p>
                )}
                {onCancel && (
                  <Button size="sm" variant="outline" onClick={() => onCancel(execution.id)}>
                    Cancel
                  </Button>
                )}
              </div>
            )}
            {execution.status === "cancelled" && (
              <p className="m-0 text-sm text-muted-foreground">Cancelled here. What it had already done is not undone.</p>
            )}
            {execution.status === "error" && execution.error && (
              <Alert tone="danger">
                <AlertDescription>{execution.error}</AlertDescription>
              </Alert>
            )}
            {Object.keys(execution.args).length > 0 && (
              <div>
                <h4 className={PART}>Arguments</h4>
                <CodePanel
                  bare
                  language="json"
                  code={JSON.stringify(execution.args, null, 2)}
                  className="bg-[var(--fui-surface-inset)]"
                />
              </div>
            )}
            {execution.result !== undefined && (
              <div>
                <h4 className={PART}>Result</h4>
                <ResultView result={execution.result} />
              </div>
            )}
          </DisclosurePanel>
        </Disclosure>
      ))}
    </section>
  );
}
