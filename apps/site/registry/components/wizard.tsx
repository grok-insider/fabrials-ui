"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ActionBar, Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from "@fabrials/ui";
import { errorMessage } from "@/registry/mcp/types";

export interface WizardStep {
  title: string;
  content: ReactNode;
  /** Runs before the next step and before the end. What it returns is what is wrong. */
  validate?: () => string | null | Promise<string | null>;
}

/** A form in steps. The host holds the step, so a tool can fill in the answers and leave a person at the last one. */
export function Wizard({
  steps,
  step,
  onStepChange,
  onComplete,
  completeLabel = "Complete",
}: {
  steps: WizardStep[];
  step: number;
  onStepChange: (step: number) => void;
  onComplete: () => unknown | Promise<unknown>;
  /** What the last key does: "Create workspace". */
  completeLabel?: string;
}) {
  const id = useId();
  const card = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const index = Math.max(0, Math.min(step, steps.length - 1));
  const current = steps[index];
  const last = index === steps.length - 1;

  // The focus follows a person who moves on or back, and stays where it is when a tool changes the step.
  useEffect(() => {
    if (moved.current) card.current?.focus();
    moved.current = false;
  }, [index]);

  if (!current) return null;
  const go = (next: number) => {
    moved.current = true;
    onStepChange(next);
  };
  const advance = async () => {
    setPending(true);
    setError("");
    try {
      const invalid = await current.validate?.();
      if (invalid) setError(invalid);
      else if (last) await onComplete();
      else go(index + 1);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  };
  return (
    // The bar sticks to the window, so the card clips its corners and does not become a box that scrolls.
    <Card ref={card} tabIndex={-1} aria-labelledby={`${id}-title ${id}-step`} className="overflow-clip outline-none">
      <CardHeader>
        <CardTitle as="h3" id={`${id}-title`}>
          {current.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {current.content}
        {error && (
          <Alert tone="danger">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
      <ActionBar
        className="ps-5"
        start={
          <span id={`${id}-step`} className="text-sm text-muted-foreground">
            Step {index + 1} of {steps.length}
          </span>
        }
        end={
          <>
            {index > 0 && (
              <Button
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setError("");
                  go(index - 1);
                }}
              >
                Back
              </Button>
            )}
            <Button loading={pending} onClick={() => void advance()}>
              {last ? completeLabel : "Continue"}
            </Button>
          </>
        }
      />
    </Card>
  );
}
