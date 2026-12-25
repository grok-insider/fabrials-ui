"use client";
import { useRef, useState, type ReactNode } from "react";
import { Alert, AlertDescription, Button } from "@fabrials/ui";
import { errorMessage } from "@/registry/mcp/types";

/** A key that runs one thing at a time, shows it at work and says under itself what went wrong. */
export function ActionButton({
  action,
  children,
  disabled = false,
}: {
  action: () => unknown | Promise<unknown>;
  children: ReactNode;
  disabled?: boolean;
}) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        disabled={disabled}
        loading={pending}
        onClick={async () => {
          if (busy.current) return;
          busy.current = true;
          setPending(true);
          setError("");
          try {
            await action();
          } catch (failure) {
            setError(errorMessage(failure));
          } finally {
            setPending(false);
            busy.current = false;
          }
        }}
      >
        {children}
      </Button>
      {error && (
        <Alert tone="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
