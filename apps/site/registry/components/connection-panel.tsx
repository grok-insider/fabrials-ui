"use client";
import { useState, type ComponentProps } from "react";
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  NativeSelect,
  PasswordInput,
  StatusDot,
} from "@fabrials/ui";
import { BrowserOAuthProvider } from "@/registry/mcp/oauth";
import type { ConnectionOptions } from "@/registry/mcp/client";
import { errorMessage } from "@/registry/mcp/types";

const STATES: Record<string, ComponentProps<typeof StatusDot>> = {
  disconnected: { label: "Not connected", hollow: true },
  connecting: { label: "Connecting", pulse: true },
  connected: { label: "Connected", tone: "success" },
  error: { label: "Not connected", tone: "danger" },
};

/** Where an MCP server is and how to get in. Connected, it is one line with the address and the way out. */
export function ConnectionPanel({
  status,
  error,
  protocol,
  onConnect,
  onDisconnect,
  defaultEndpoint = "",
}: {
  status: string;
  error?: string;
  protocol?: string;
  onConnect: (options: ConnectionOptions) => Promise<void>;
  onDisconnect: () => Promise<void>;
  defaultEndpoint?: string;
}) {
  const [endpoint, setEndpoint] = useState(defaultEndpoint);
  const [auth, setAuth] = useState("none");
  const [token, setToken] = useState("");
  const [clientId, setClientId] = useState("");
  const [version, setVersion] = useState<"auto" | "current" | "legacy">("auto");
  const [localError, setLocalError] = useState("");
  const connected = status === "connected";
  const busy = status === "connecting";
  const failure = localError || error;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h3">Server connection</CardTitle>
        <CardAction>
          <StatusDot role="status" {...(STATES[status] ?? { label: status })} />
        </CardAction>
      </CardHeader>
      <CardContent className="@container">
        <form
          className={connected ? "flex flex-wrap items-center justify-between gap-4" : "grid gap-4"}
          onSubmit={async (event) => {
            event.preventDefault();
            if (connected) return void onDisconnect();
            setLocalError("");
            // The token leaves this form as it is sent: from here on only the open connection has it.
            const secret = token;
            setToken("");
            try {
              const url = new URL(endpoint, location.origin).href;
              await onConnect({
                endpoint: url,
                token: auth === "bearer" ? secret : undefined,
                oauth: auth === "oauth" ? new BrowserOAuthProvider(url, { clientId: clientId || undefined }) : undefined,
                protocol: version,
              });
            } catch (problem) {
              setLocalError(errorMessage(problem));
            }
          }}
        >
          {connected ? (
            <div className="min-w-0 text-sm">
              <code className="font-mono text-[13px] [overflow-wrap:anywhere]">{endpoint}</code>
              {protocol && <span className="block text-muted-foreground">Protocol {protocol}</span>}
            </div>
          ) : (
            <div className="grid items-start gap-3 @xl:grid-cols-[2fr_1fr_1fr]">
              <Field label="Address" required disabled={busy}>
                <Input
                  className="font-mono"
                  value={endpoint}
                  onChange={(event) => setEndpoint(event.target.value)}
                  placeholder="https://your-server.com/mcp"
                />
              </Field>
              <Field label="Authentication" disabled={busy}>
                <NativeSelect
                  value={auth}
                  onChange={(event) => {
                    setAuth(event.target.value);
                    setToken("");
                  }}
                >
                  <option value="none">None</option>
                  <option value="bearer">Token</option>
                  <option value="oauth">OAuth</option>
                </NativeSelect>
              </Field>
              <Field label="Protocol" disabled={busy}>
                <NativeSelect value={version} onChange={(event) => setVersion(event.target.value as typeof version)}>
                  <option value="auto">Automatic</option>
                  <option value="current">2026-07-28</option>
                  <option value="legacy">Older handshake</option>
                </NativeSelect>
              </Field>
              {auth === "bearer" && (
                <Field label="Token" description="Kept in memory and gone when you leave this page." required disabled={busy}>
                  <PasswordInput
                    autoComplete="off"
                    inputClassName="font-mono"
                    showLabel="Show token"
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                  />
                </Field>
              )}
              {auth === "oauth" && (
                <Field label="Client ID" description="Left empty, this page introduces itself to the server." optional disabled={busy}>
                  <Input className="font-mono" value={clientId} onChange={(event) => setClientId(event.target.value)} />
                </Field>
              )}
            </div>
          )}
          {failure && !connected && (
            <Alert tone="danger">
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {/* One key for the two ways, so that the focus stays on it when the state changes. */}
            <Button type="submit" variant={connected ? "outline" : "default"} loading={busy}>
              {connected ? "Disconnect" : "Connect"}
            </Button>
            {busy && (
              <Button variant="outline" onClick={() => void onDisconnect()}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
