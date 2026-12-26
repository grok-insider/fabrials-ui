// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { Comparison } from "@/registry/components/comparison";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { DataTable } from "@/registry/components/data-explorer";
import { DateRangePicker } from "@/registry/components/date-range";
import { ExecutionLog } from "@/registry/components/execution-log";
import { ResourceExplorer } from "@/registry/components/resource-explorer";
import { ResultView } from "@/registry/components/result-view";
import { ToolCatalog } from "@/registry/components/tool-catalog";
import { Wizard } from "@/registry/components/wizard";
import { loadValidator } from "@/registry/mcp/schema";
import type { Execution } from "@/registry/mcp/types";
vi.mock(import("@/registry/mcp/schema"), { spy: true });
afterEach(cleanup);
it("validates a composed schema through the JSON editor", async () => {
  const submit = vi.fn();
  render(
    <ArgumentsForm
      schema={{
        type: "object",
        properties: { ids: { type: "array", items: { type: "integer" } } },
        required: ["ids"],
      }}
      onSubmit={submit}
    />,
  );
  await userEvent.clear(screen.getByRole("textbox"));
  await userEvent.paste('{"ids":[1,2]}');
  await userEvent.click(screen.getByRole("button", { name: "Run tool" }));
  expect(submit).toHaveBeenCalledWith({ ids: [1, 2] });
});
it("asks for the validator when somebody enters a form, and not with the page", async () => {
  vi.mocked(loadValidator).mockClear();
  render(<ArgumentsForm schema={{ type: "object", properties: { query: { type: "string" } } }} onSubmit={vi.fn()} />);
  expect(loadValidator).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(loadValidator).toHaveBeenCalled();
});
it("renders server HTML as text and blocks javascript links", () => {
  render(
    <ResultView
      result={{
        content: [
          { type: "text", text: "<img src=x onerror=alert(1)>" },
          { type: "resource_link", uri: "javascript:alert(1)", name: "unsafe" },
        ],
      }}
    />,
  );
  expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
  expect(document.querySelector("img")).toBeNull();
  expect(document.querySelector("a")).toBeNull();
});
it("does not run a confirmation action when cancelled", async () => {
  const action = vi.fn();
  const change = vi.fn();
  render(
    <ConfirmationDialog
      open
      onOpenChange={change}
      title="Apply changes?"
      description="This would modify the example."
      onConfirm={action}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(action).not.toHaveBeenCalled();
  expect(change).toHaveBeenCalledWith(false);
});
it("falls back safely when an upstream schema has malformed fields", () => {
  render(
    <ArgumentsForm
      schema={
        {
          type: "object",
          properties: { broken: null },
        } as unknown as import("@/registry/mcp/types").JsonSchema
      }
      onSubmit={() => {}}
    />,
  );
  expect(
    screen.getByRole("textbox", { name: "Arguments (JSON)" }),
  ).toBeTruthy();
});

it("leaves the key of a form to the footer it stands in", async () => {
  const submit = vi.fn();
  render(
    <>
      <ArgumentsForm
        id="answer"
        submitLabel={null}
        schema={{ type: "object", properties: { nights: { type: "integer" } }, required: ["nights"] }}
        onSubmit={submit}
      />
      <button type="submit" form="answer">
        Send
      </button>
    </>,
  );
  expect(screen.getAllByRole("button")).toHaveLength(1);
  await userEvent.type(screen.getByRole("spinbutton", { name: /nights/ }), "3");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(submit).toHaveBeenCalledWith({ nights: 3 });
});

it("points at one option, says why and never leaves a cell without words", () => {
  render(
    <Comparison
      caption="Plans"
      note="Team has room for all of you."
      columns={[
        { id: "solo", title: "Solo" },
        { id: "team", title: "Team", recommended: true },
      ]}
      rows={[{ id: "members", label: "Members", highlighted: true, values: { team: "10" } }]}
    />,
  );
  const table = screen.getByRole("table", { name: "Plans" });
  expect(screen.getByRole("status").textContent).toBe("Team has room for all of you.");
  expect(within(table).getByRole("columnheader", { name: /Team.*Best fit/ })).toBeTruthy();
  expect(within(table).getByRole("rowheader", { name: "Members (highlighted)" })).toBeTruthy();
  expect(within(table).getByText("Not stated")).toBeTruthy();
});

it("sorts numbers as numbers, and names each checkbox after its row", async () => {
  const pick = vi.fn();
  const rows = [
    { id: "a", name: "Harbour map", issues: 9 },
    { id: "b", name: "Tide alerts", issues: 10 },
  ];
  render(
    <DataTable
      rows={rows}
      columns={[
        { key: "name", label: "Project" },
        { key: "issues", label: "Issues", numeric: true },
      ]}
      onSelectionChange={pick}
    />,
  );
  const names = () => screen.getAllByRole("rowheader").map((cell) => cell.textContent);
  await userEvent.click(screen.getByRole("button", { name: "Issues" }));
  expect(names()).toEqual(["Harbour map", "Tide alerts"]);
  await userEvent.click(screen.getByRole("button", { name: "Issues" }));
  expect(names()).toEqual(["Tide alerts", "Harbour map"]);
  expect(screen.getByRole("columnheader", { name: "Issues" }).getAttribute("aria-sort")).toBe("descending");
  await userEvent.click(screen.getByRole("checkbox", { name: "Tide alerts" }));
  expect(pick).toHaveBeenCalledWith(["b"]);
});

const call = (id: string, patch: Partial<Execution>): Execution => ({
  id,
  name: "search_projects",
  source: "agent",
  status: "success",
  startedAt: 0,
  args: {},
  ...patch,
});

it("opens the newest call, and keeps the focus when the history goes", async () => {
  function Log() {
    const [calls, setCalls] = useState([call("2", { status: "error", error: "The server is asleep." }), call("1", {})]);
    return <ExecutionLog executions={calls} onClear={() => setCalls([])} />;
  }
  render(<Log />);
  const [newest, oldest] = screen.getAllByRole("group");
  expect(newest).toHaveProperty("open", true);
  expect(oldest).toHaveProperty("open", false);
  expect(within(newest!).getByText("The server is asleep.")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Clear history" }));
  expect(screen.getByText("Nothing has run yet.")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("region", { name: "Activity" }));
});

it("opens the calendar on the first day chosen, and drops an end that comes before a new start", async () => {
  function Stay() {
    const [stay, setStay] = useState({ from: "2027-02-10", to: "2027-02-14" });
    return <DateRangePicker value={stay} onChange={setStay} min="2027-01-01" />;
  }
  render(<Stay />);
  await userEvent.click(screen.getByRole("button", { name: "Open calendar" }));
  await waitFor(() => expect(document.activeElement?.getAttribute("data-day")).toBe("2027-02-10"));
  expect(screen.getByRole("dialog", { name: "Calendar" }).contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open calendar" })));
  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2027-02-20" } });
  expect(screen.getByLabelText("End date")).toHaveProperty("value", "");
});

it("moves the focus with the person who goes on, and not when a tool changes the step", async () => {
  const steps = [
    { title: "Dates", content: <input aria-label="Nights" />, validate: () => null },
    { title: "Guest", content: <input aria-label="Name" />, validate: () => "Enter a name." },
  ];
  function Form() {
    const [step, setStep] = useState(0);
    return (
      <>
        <button onClick={() => setStep(1)}>Tool</button>
        <button onClick={() => setStep(0)}>Tool back</button>
        <Wizard steps={steps} step={step} onStepChange={setStep} onComplete={() => {}} completeLabel="Reserve" />
      </>
    );
  }
  render(<Form />);
  const tool = screen.getByRole("button", { name: "Tool" });
  await userEvent.click(tool);
  expect(document.activeElement).toBe(tool);
  await userEvent.click(screen.getByRole("button", { name: "Tool back" }));
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(document.activeElement).toBe(screen.getByRole("region", { name: "Guest Step 2 of 2" }));
  await userEvent.click(screen.getByRole("button", { name: "Reserve" }));
  expect(screen.getByRole("alert").textContent).toContain("Enter a name.");
});

it("reads a resource when it is opened, and not again for what is opened inside", async () => {
  const read = vi.fn(async () => ({ contents: [{ uri: "demo://a", mimeType: "text/plain", text: "Tide tables" }] }));
  render(<ResourceExplorer resources={[{ uri: "demo://a", name: "Tides" }]} onRead={read} />);
  expect(read).not.toHaveBeenCalled();
  await userEvent.click(screen.getByText("Tides"));
  await waitFor(() => expect(screen.getByText("Tide tables")).toBeTruthy());
  await userEvent.click(screen.getByText("Raw JSON"));
  await waitFor(() => expect(screen.getByText(/"contents"/)).toBeTruthy());
  expect(read).toHaveBeenCalledTimes(1);
});

it("goes through the tools with the arrows, and says when none matches", async () => {
  // jsdom has no layout, so it has nothing to scroll.
  Element.prototype.scrollIntoView = () => {};
  const inputSchema = { type: "object" };
  function Catalog() {
    const [name, setName] = useState("first");
    return <ToolCatalog tools={[{ name: "first", inputSchema }, { name: "second", inputSchema }]} selected={name} onSelect={(tool) => setName(tool.name)} />;
  }
  render(<Catalog />);
  await userEvent.click(screen.getByRole("option", { name: /first/ }));
  await userEvent.keyboard("{ArrowDown}");
  expect(screen.getByRole("option", { name: /second/ }).getAttribute("aria-selected")).toBe("true");
  await userEvent.type(screen.getByRole("searchbox", { name: "Search tools" }), "third");
  expect(screen.getByText("No matching tools.")).toBeTruthy();
});
