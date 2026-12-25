"use client";

// What an alert needs from the browser. `Alert` itself has no hook, so a Server Component can render it.
import { useEffect, useRef, useState } from "react";
import type { AlertLabels, AlertProps } from "./alert";
import { Button } from "./button";
import { useLabels } from "./labels";
import { prefersReducedMotion } from "./reduced-motion";

const LABELS: AlertLabels = { retry: "Try again", retrying: "Trying again" };

type AlertRetryProps = Pick<AlertProps, "labels" | "retrying"> & Required<Pick<AlertProps, "onRetry">>;

/** The key stays where it is while it works, and the focus with it. What the notice says next is read by its own live region. */
export function AlertRetry({ onRetry, retrying = false, labels: own }: AlertRetryProps) {
  const labels = useLabels("alert", LABELS, own);
  const [pending, setPending] = useState(false);
  async function retry() {
    const work = onRetry();
    if (!(work instanceof Promise)) return;
    setPending(true);
    // The words of the notice say that it failed again, and they are the host's.
    await work.catch(() => undefined);
    setPending(false);
  }
  return (
    <div className="fui-actions fui-alert-action">
      <Button loading={pending || retrying} loadingLabel={labels.retrying} onClick={retry} size="sm" variant="outline">
        {labels.retry}
      </Button>
    </div>
  );
}

export function AlertReveal() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    mark.current?.parentElement?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);
  return <span hidden ref={mark} />;
}
