"use client";

import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, NativeSelect, PasswordInput } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import {
  accountsReason,
  apiKeyFieldsLabels,
  apiKeyFormLabels,
  type AccountsHeadingLevel,
  type ApiKeyFieldsLabels,
  type ApiKeyFormLabels,
  type SomeOf,
} from "./accounts-labels";
import { useWords } from "./accounts-parts";

export interface ApiKeyEnrollment {
  provider: string;
  alias: string;
  key: string;
}

const PROVIDERS = [
  { id: "openai", label: "OpenAI API" },
  { id: "nous", label: "Nous API" },
];

/** What an account with a key of its own needs, for a form of the host's: `provider`, `alias` and `api_key` are its names in it. */
export function ApiKeyFields({
  provider,
  alias,
  secret,
  onProviderChange,
  onAliasChange,
  onSecretChange,
  pending = false,
  lockedIdentity = false,
  providers = PROVIDERS,
  error,
  labels,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  provider: string;
  alias: string;
  /** The key, for a host that holds it. Without it the field keeps what is written, and the form reads it as `api_key`. */
  secret?: string;
  onProviderChange: (value: string) => void;
  onAliasChange: (value: string) => void;
  /** A `secret` without it is shown and cannot be written. */
  onSecretChange?: (value: string) => void;
  /** The form is being saved: what is written stays, and so does the focus. */
  pending?: boolean;
  /** For a new key of an account there is: its provider and its name are not to be changed. */
  lockedIdentity?: boolean;
  providers?: readonly { id: string; label: string }[];
  /** What is wrong with the key, and what to do. It is said as it appears, under the field. */
  error?: ReactNode;
  labels?: SomeOf<ApiKeyFieldsLabels>;
}) {
  const text = useWords("apiKeyFields", apiKeyFieldsLabels, labels);
  return (
    <div {...props} className={classes("fb-form", className)}>
      <Field disabled={pending || lockedIdentity} label={text.provider}>
        <NativeSelect name="provider" onChange={(event) => onProviderChange(event.target.value)} value={provider}>
          {providers.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field description={lockedIdentity ? undefined : text.accountHint} disabled={lockedIdentity} label={text.account}>
        <Input
          autoCapitalize="none"
          autoComplete="off"
          maxLength={40}
          name="alias"
          onChange={(event) => onAliasChange(event.target.value)}
          pattern="[A-Za-z0-9_\-]+"
          readOnly={pending}
          required
          spellCheck={false}
          value={alias}
        />
      </Field>
      <Field error={error} label={text.secret}>
        <PasswordInput
          autoComplete="off"
          capsLockLabel={null}
          inputClassName="fb-mono"
          maxLength={8192}
          name="api_key"
          onChange={onSecretChange && ((event) => onSecretChange(event.target.value))}
          readOnly={pending || (secret !== undefined && !onSecretChange)}
          required
          showLabel={text.showSecret}
          value={secret}
        />
      </Field>
    </div>
  );
}

/**
 * A form for an account with a key of its own. The key is in it until it is saved, and nowhere else.
 * @deprecated 0.14: use `ApiKeyFields` in a form of your own, with `pending` while it is sent and `error` for what came back.
 */
export function ApiKeyForm({
  onSave,
  accounts,
  labels,
  fieldsLabels,
  headingLevel = 2,
  ...props
}: Omit<ComponentProps<"section">, "children"> & {
  onSave: (input: ApiKeyEnrollment) => Promise<void>;
  /** The accounts there are. The line that says which one was saved goes when it is not among them any more. */
  accounts?: readonly { provider: string; alias: string }[];
  labels?: SomeOf<ApiKeyFormLabels>;
  /** The words of the three fields inside the form. */
  fieldsLabels?: SomeOf<ApiKeyFieldsLabels>;
  /** The title. It looks the same at every level. */
  headingLevel?: AccountsHeadingLevel;
}) {
  const text = useWords("apiKeyForm", apiKeyFormLabels, labels);
  const [provider, setProvider] = useState("openai");
  const [alias, setAlias] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ reason: string; turn: number } | null>(null);
  const [saved, setSaved] = useState<{ provider: string; alias: string } | null>(null);
  const there = saved && (accounts?.some((account) => account.provider === saved.provider && account.alias === saved.alias) ?? true);
  // What was said is of what was sent: a letter more, and it is not.
  const edit = (write: (value: string) => void) => (value: string) => {
    write(value);
    setFailure(null);
    setSaved(null);
  };
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const account = { provider, alias: alias.trim() };
    setBusy(true);
    setSaved(null);
    try {
      await onSave({ ...account, key: key.trim() });
      setKey("");
      setFailure(null);
      setSaved(account);
    } catch (error) {
      setFailure((last) => ({ reason: accountsReason(error), turn: (last?.turn ?? 0) + 1 }));
    }
    setBusy(false);
  }
  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle as={`h${headingLevel}` as "h2"}>{text.title}</CardTitle>
        <CardDescription>{text.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="fb-form" onSubmit={(event) => void save(event)}>
          <ApiKeyFields
            alias={alias}
            error={failure && <bdi key={failure.turn}>{failure.reason}</bdi>}
            labels={fieldsLabels}
            onAliasChange={edit(setAlias)}
            onProviderChange={edit((value) => {
              setProvider(value);
              setKey("");
            })}
            onSecretChange={edit(setKey)}
            pending={busy}
            provider={provider}
            secret={key}
          />
          <div className="fui-actions">
            <Button loading={busy} loadingLabel={text.saving} type="submit">
              {text.save}
            </Button>
            <span className="fb-muted" role="status">
              {there && text.saved(saved.provider, saved.alias)}
            </span>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
