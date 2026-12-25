"use client";
import { useId } from "react";
import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  buttonVariants,
} from "@fabrials/ui";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { safeUrl } from "@/registry/components/result-view";
import type { Elicitation } from "@/registry/mcp/provider";

/** What a server asks a person for in the middle of a call: a few answers, or a step on a page of its own. */
export function ElicitationDialog({ request }: { request?: Elicitation }) {
  const form = useId();
  if (!request) return null;
  const { params, respond } = request;
  const page = params.mode === "url" ? safeUrl(params.url) : undefined;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) respond({ action: "cancel" });
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>The server needs an answer</DialogTitle>
          <DialogDescription>{params.message}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {params.mode !== "url" ? (
            <ArgumentsForm
              id={form}
              schema={params.requestedSchema}
              submitLabel={null}
              onSubmit={(content) => respond({ action: "accept", content: content as Record<string, string | number | boolean | string[]> })}
            />
          ) : page ? (
            <div className="grid justify-items-start gap-3">
              {/* A person reads where the page is before opening it. */}
              <code className="font-mono text-[13px] [overflow-wrap:anywhere]">{page}</code>
              <a className={buttonVariants({ variant: "outline" })} href={page} target="_blank" rel="noopener noreferrer">
                Open the page
              </a>
              <p className="m-0 text-sm text-muted-foreground">Finish there, then come back and continue.</p>
            </div>
          ) : (
            <Alert tone="danger">
              <AlertDescription>This address cannot be opened safely.</AlertDescription>
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => respond({ action: "decline" })}>
            Decline
          </Button>
          {params.mode !== "url" ? (
            <Button type="submit" form={form}>
              Send
            </Button>
          ) : (
            page && <Button onClick={() => respond({ action: "accept" })}>Continue</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
