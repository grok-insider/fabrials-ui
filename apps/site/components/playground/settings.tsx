"use client";

import { useRef, useState } from "react";
import {
  ActionBar,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ConfirmActionButton,
  Field,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  Meter,
  NumberField,
  SettingsSection,
  Switch,
  plural,
} from "@fabrials/ui";
import { Done } from "@/components/playground/parts";

const initial = { name: "Harbour", address: "harbour", city: "Madrid", days: 90, failures: true, members: false, summary: true };
type Settings = typeof initial;

const cities = ["Bogotá", "Lisbon", "London", "Madrid", "Mumbai", "Nairobi", "New York", "Sydney", "São Paulo", "Tokyo"];

/** The settings of a workspace: what is wrong, how much is not saved yet, and a question before what cannot be undone. */
export function SettingsDemo() {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<{ name?: string; address?: string }>({});
  const [saving, setSaving] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const name = useRef<HTMLInputElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const changes = (Object.keys(saved) as (keyof Settings)[]).filter((key) => values[key] !== saved[key]).length;

  const change = <Key extends keyof Settings>(key: Key, value: Settings[Key]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const save = async () => {
    const wrong = {
      name: values.name.trim() ? undefined : "Give the workspace a name.",
      address: /^[a-z0-9-]+$/.test(values.address) ? undefined : "Use only lowercase letters, numbers and hyphens.",
    };
    if (!wrong.name && !wrong.address) {
      setSaving(true);
      await new Promise((resolve) => setTimeout(resolve, 700));
      setSaving(false);
      // Only the server knows who has an address.
      if (values.address === "port") wrong.address = "Another workspace has this address.";
      else setSaved(values);
    }
    setErrors(wrong);
    (wrong.name ? name : wrong.address ? address : null)?.current?.focus();
  };

  if (deleted)
    return (
      <Done
        title={`${saved.name} is deleted`}
        description="This is an example, so nothing was lost."
        action="Bring it back"
        onAction={() => {
          setValues(saved);
          setDeleted(false);
        }}
      />
    );

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <SettingsSection headingLevel={3} title="General" description="How people find the workspace.">
          <div className="grid max-w-lg gap-5">
            <Field label="Name" error={errors.name} required>
              <Input ref={name} autoComplete="off" value={values.name} onChange={({ target }) => change("name", target.value)} />
            </Field>
            <Field label="Address" description="Try “port”, which somebody else has." error={errors.address} required>
              <InputGroup className="font-mono">
                <InputGroupAddon>
                  <InputGroupText>fabrials.app/</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  ref={address}
                  // One address, in two inks.
                  className="ps-1"
                  autoComplete="off"
                  spellCheck={false}
                  value={values.address}
                  onChange={({ target }) => change("address", target.value)}
                />
              </InputGroup>
            </Field>
            <Field label="Time zone" description="The reports are made at eight in the morning there.">
              <Combobox items={cities} value={values.city} onValueChange={(city) => city && change("city", city)}>
                <ComboboxInput />
                <ComboboxContent>
                  <ComboboxEmpty>No city has that name.</ComboboxEmpty>
                  <ComboboxList>
                    {(city: string) => (
                      <ComboboxItem key={city} value={city}>
                        {city}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </Field>
          </div>
        </SettingsSection>
        <SettingsSection headingLevel={3} title="Notifications" description="What is worth an email.">
          <div className="grid max-w-lg gap-5">
            <Switch
              labelPosition="start"
              label="A run fails"
              description="At once, with the step where it stopped."
              checked={values.failures}
              onCheckedChange={(on) => change("failures", on)}
            />
            <Switch
              labelPosition="start"
              label="Somebody joins"
              description="The name, and who sent the invitation."
              checked={values.members}
              onCheckedChange={(on) => change("members", on)}
            />
            <Switch
              labelPosition="start"
              label="Summary of the week"
              description="On Mondays: what ran, what failed and what it cost."
              checked={values.summary}
              onCheckedChange={(on) => change("summary", on)}
            />
          </div>
        </SettingsSection>
        <SettingsSection headingLevel={3} title="History" description="A shorter history leaves more room for files.">
          <div className="grid max-w-lg gap-5">
            <Field label="Keep runs for">
              <NumberField
                unit="days"
                min={7}
                max={365}
                value={values.days}
                onValueChange={(days) => days !== null && change("days", days)}
                className="max-w-44"
              />
            </Field>
            <Meter label="Storage" hint="18.4 GB of 50 GB" value={18.4} max={50} />
          </div>
        </SettingsSection>
        <ActionBar
          className="mt-6 bg-background px-0"
          start={
            <span role="status" className="text-sm text-muted-foreground">
              {changes ? plural(changes, { one: "{count} change to save", other: "{count} changes to save" }) : "Everything is saved"}
            </span>
          }
          end={
            <>
              {/* Focusable when off: a key that has done its work keeps the keyboard's place. */}
              <Button
                variant="ghost"
                disabled={!changes || saving}
                focusableWhenDisabled
                onClick={() => {
                  setValues(saved);
                  setErrors({});
                }}
              >
                Discard
              </Button>
              <Button type="submit" disabled={!changes} focusableWhenDisabled loading={saving}>
                Save changes
              </Button>
            </>
          }
        />
      </form>
      <SettingsSection
        headingLevel={3}
        className="border-t-0"
        title="Delete workspace"
        description="Its files, its history and its address go with it."
      >
        <ConfirmActionButton
          buttonProps={{ variant: "outline" }}
          title={`Delete ${saved.name}?`}
          description="Nobody can bring it back, not even us."
          acknowledgement={{ label: "Its files can be lost", error: "Tick this first." }}
          destructive
          confirmLabel="Delete workspace"
          onConfirm={() => setDeleted(true)}
        >
          Delete workspace
        </ConfirmActionButton>
      </SettingsSection>
    </>
  );
}
