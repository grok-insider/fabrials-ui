"use client";
import { useState } from "react";
import { Alert, AlertDescription, Button, Field, FieldGroup, Input, NativeCheckbox, NativeSelect, Textarea } from "@fabrials/ui";
import { loadValidator, simpleFields, validateArguments } from "@/registry/mcp/schema";
import { errorMessage, type JsonSchema } from "@/registry/mcp/types";

const INPUT_TYPES: Record<string, string> = { integer: "number", number: "number", date: "date", email: "email" };

/** What the fields hold, in the types the schema asks for. A field left empty is not sent unless it is required. */
function readFields(schema: Exclude<JsonSchema, boolean>, data: FormData) {
  const args: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(schema.properties ?? {})) {
    if (typeof field === "boolean") continue;
    const raw = data.get(name);
    if (field.type === "boolean") args[name] = field.enum ? raw === "true" : raw === "on";
    else if (raw !== "" || schema.required?.includes(name))
      args[name] = field.type === "number" || field.type === "integer" ? Number(raw) : String(raw ?? "");
  }
  return args;
}

/** A form for the arguments of a tool: fields for a flat schema, JSON for one with lists, objects or alternatives. */
export function ArgumentsForm({
  schema,
  onSubmit,
  submitLabel = "Run tool",
  disabled = false,
  initialValues = {},
  id,
}: {
  schema: JsonSchema;
  /** Gets arguments the schema accepts. What it throws is said under the fields, and it is never called again by itself. */
  onSubmit: (args: Record<string, unknown>) => unknown | Promise<unknown>;
  /** `null` draws no key: put a `<Button type="submit" form={id}>` where it belongs, such as the footer of a dialog. */
  submitLabel?: string | null;
  disabled?: boolean;
  initialValues?: Record<string, unknown>;
  id?: string;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [json, setJson] = useState(JSON.stringify(initialValues, null, 2));
  const flat = simpleFields(schema) ? schema : undefined;
  return (
    <form
      id={id}
      className="grid gap-4"
      // It comes while somebody fills the form in, so that sending does not wait. If it fails, sending asks again and says so.
      onFocus={() => void loadValidator().catch(() => {})}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending || disabled) return;
        const data = new FormData(event.currentTarget);
        setPending(true);
        try {
          const args = flat ? readFields(flat, data) : JSON.parse(json);
          if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("Arguments must be a JSON object.");
          const invalid = await validateArguments(schema, args);
          if (invalid) throw new Error(invalid);
          setError("");
          await onSubmit(args);
        } catch (failure) {
          setError(errorMessage(failure));
        } finally {
          setPending(false);
        }
      }}
    >
      {flat ? (
        <FieldGroup className="empty:hidden">
          {Object.entries(flat.properties ?? {}).map(([name, field]) => {
            if (typeof field === "boolean") return null;
            const label = field.title ?? <code className="font-mono text-[0.92em]">{name}</code>;
            const value = initialValues[name] ?? field.default;
            if (field.type === "boolean" && !field.enum)
              return (
                <NativeCheckbox
                  key={name}
                  name={name}
                  label={label}
                  description={field.description}
                  defaultChecked={Boolean(value)}
                  disabled={disabled}
                />
              );
            return (
              <Field
                key={name}
                label={label}
                description={field.description}
                required={flat.required?.includes(name)}
                disabled={disabled}
              >
                {field.enum ? (
                  <NativeSelect name={name} defaultValue={String(value ?? "")}>
                    <option value="">Select…</option>
                    {field.enum.map((option) => (
                      <option key={String(option)}>{String(option)}</option>
                    ))}
                  </NativeSelect>
                ) : (
                  <Input
                    name={name}
                    type={INPUT_TYPES[String(field.type)] ?? INPUT_TYPES[String(field.format)] ?? "text"}
                    step={field.type === "integer" ? 1 : "any"}
                    min={typeof field.minimum === "number" ? field.minimum : undefined}
                    max={typeof field.maximum === "number" ? field.maximum : undefined}
                    defaultValue={String(value ?? "")}
                  />
                )}
              </Field>
            );
          })}
        </FieldGroup>
      ) : (
        <Field
          label="Arguments (JSON)"
          description="These arguments hold lists or objects that a form cannot show, so they are written as JSON."
          disabled={disabled}
        >
          <Textarea
            value={json}
            onChange={(event) => setJson(event.target.value)}
            rows={8}
            spellCheck={false}
            className="font-mono"
          />
        </Field>
      )}
      {error && (
        <Alert tone="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {submitLabel !== null && (
        <Button type="submit" className="justify-self-start" loading={pending} disabled={disabled}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
}
