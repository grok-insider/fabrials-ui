import { useState, type FormEvent } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  NativeCheckbox,
  NativeSelect,
  PageHeader,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fabrials/ui";

const meta = { title: "Tests/Enterprise", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The browser's own form round the library's controls: what is saved is what the browser collects from them. */
function EnterpriseDemo() {
  const [saved, setSaved] = useState("");
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaved(`${data.get("density") === "compact" ? "Compact" : "Comfortable"} density, notifications ${data.has("notifications") ? "on" : "off"}.`);
  };
  return (
    <main className="catalogue">
      <PageHeader title="Workspace preferences" description="Native form behavior and shared presentation without product-specific state." />
      <section aria-label="Preference patterns" className="catalogue-grid">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Preferences apply to this example only.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="catalogue-stack" onSubmit={save}>
              <Field label="Density">
                <NativeSelect defaultValue="comfortable" name="density">
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </NativeSelect>
              </Field>
              <NativeCheckbox defaultChecked label="Notifications" name="notifications" />
              <div className="fui-actions">
                <Button type="submit">Save preferences</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="catalogue-stack" style={{ alignContent: "start" }}>
          <Alert>
            <AlertTitle>{saved ? "Preferences saved" : "Ready to configure"}</AlertTitle>
            <AlertDescription>{saved || "Changes remain local to the component preview."}</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <AlertTitle>Connection unavailable</AlertTitle>
            <AlertDescription>Your existing data has not been changed. Reconnect before trying again.</AlertDescription>
          </Alert>
        </div>
      </section>
      <section aria-label="Connected services">
        <Table aria-label="Connected services" regionLabel="Service status">
          <TableCaption>Synthetic connection inventory</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Service</TableHead>
              <TableHead scope="col">State</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Team workspace</TableCell>
              <TableCell>Connected</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Operations</TableCell>
              <TableCell>Reconnect required</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>
    </main>
  );
}

export const Preferences: Story = { render: () => <EnterpriseDemo /> };
