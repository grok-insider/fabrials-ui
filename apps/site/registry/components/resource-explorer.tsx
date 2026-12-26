"use client";
import { useState, type ComponentProps } from "react";
import type { Prompt, Resource, ResourceTemplateType } from "@modelcontextprotocol/client";
import { Alert, AlertDescription, Card, Disclosure, DisclosurePanel, DisclosureSummary, Spinner } from "@fabrials/ui";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { ResultView } from "@/registry/components/result-view";
import { errorMessage, type JsonSchema } from "@/registry/mcp/types";

type OfferProps = Omit<ComponentProps<typeof Disclosure>, "title"> & {
  name: string;
  title?: string;
  description?: string;
  address?: string;
};

/** One thing the server offers: a row with what it is, and under it what it asks for or what it holds. */
function Offer({ name, title, description, address, children, ...props }: OfferProps) {
  return (
    <Disclosure className="border-t border-separator first:border-t-0" {...props}>
      <DisclosureSummary>
        {title ?? <code className="font-mono text-[0.92em]">{name}</code>}
        {description && <span className="block text-xs font-normal text-muted-foreground">{description}</span>}
        {address && <code className="block font-mono text-xs font-normal [overflow-wrap:anywhere] text-muted-foreground">{address}</code>}
      </DisclosureSummary>
      <DisclosurePanel className="grid gap-4">{children}</DisclosurePanel>
    </Disclosure>
  );
}

/** Opening it reads it, every time: what a server holds changes. */
function ReadOffer({ read, ...offer }: OfferProps & { read: () => Promise<unknown> }) {
  const [answer, setAnswer] = useState<{ result?: unknown; error?: string }>();
  const ask = async () => {
    setAnswer(undefined);
    try {
      setAnswer({ result: await read() });
    } catch (failure) {
      setAnswer({ error: errorMessage(failure) });
    }
  };
  return (
    <Offer
      {...offer}
      onToggle={({ target, currentTarget }) => {
        // React also hands over the toggles of what is inside.
        if (target === currentTarget && currentTarget.open) void ask();
      }}
    >
      {!answer ? (
        <p role="status" className="m-0 flex items-center gap-2 text-sm">
          <Spinner aria-hidden /> Reading
        </p>
      ) : answer.error !== undefined ? (
        <Alert tone="danger" onRetry={ask}>
          <AlertDescription>{answer.error}</AlertDescription>
        </Alert>
      ) : (
        <ResultView result={answer.result} />
      )}
    </Offer>
  );
}

function FormOffer({
  schema,
  submitLabel,
  ask,
  ...offer
}: OfferProps & { schema: JsonSchema; submitLabel: string; ask: (args: Record<string, string>) => Promise<unknown> }) {
  const [result, setResult] = useState<unknown>();
  return (
    <Offer {...offer}>
      <ArgumentsForm schema={schema} submitLabel={submitLabel} onSubmit={async (args) => setResult(await ask(args as Record<string, string>))} />
      {result !== undefined && <ResultView result={result} />}
    </Offer>
  );
}

export function ResourceExplorer({
  resources,
  templates = [],
  onRead,
}: {
  resources: Resource[];
  templates?: ResourceTemplateType[];
  onRead: (uri: string) => Promise<unknown>;
}) {
  if (!resources.length && !templates.length) return <p className="m-0 text-sm text-muted-foreground">This server has no resources.</p>;
  return (
    <Card className="py-1">
      {resources.map(({ name, title, description, uri }) => (
        <ReadOffer key={uri} name={name} title={title} description={description} address={uri} read={() => onRead(uri)} />
      ))}
      {templates.map(({ name, title, description, uriTemplate }) => (
        <FormOffer
          key={uriTemplate}
          name={name}
          title={title}
          description={description}
          address={uriTemplate}
          submitLabel="Read"
          schema={{
            type: "object",
            properties: {
              uri: { type: "string", title: "Address", description: "Put a value where the braces are.", default: uriTemplate },
            },
            required: ["uri"],
          }}
          ask={({ uri }) => onRead(uri!)}
        />
      ))}
    </Card>
  );
}

export function PromptCatalog({
  prompts,
  onGet,
}: {
  prompts: Prompt[];
  onGet: (name: string, args: Record<string, string>) => Promise<unknown>;
}) {
  if (!prompts.length) return <p className="m-0 text-sm text-muted-foreground">This server has no prompts.</p>;
  return (
    <Card className="py-1">
      {prompts.map(({ name, title, description, arguments: fields = [] }) => (
        <FormOffer
          key={name}
          name={name}
          title={title}
          description={description}
          submitLabel="Get prompt"
          schema={{
            type: "object",
            properties: Object.fromEntries(fields.map((field) => [field.name, { type: "string", description: field.description }])),
            required: fields.filter((field) => field.required).map((field) => field.name),
          }}
          ask={(args) => onGet(name, args)}
        />
      ))}
    </Card>
  );
}
