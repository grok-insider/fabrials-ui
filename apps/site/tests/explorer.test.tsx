// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExplorerDemo } from "@/components/playground/explorer";
afterEach(cleanup);

const names = () => within(screen.getByRole("table")).getAllByRole("rowheader").map((cell) => cell.textContent);

it("lets a person and an agent change the same filters and the same selection", async () => {
  const user = userEvent.setup();
  render(<ExplorerDemo />);
  await user.click(screen.getByRole("button", { name: "Show me the data projects" }));
  expect(screen.getByRole("combobox", { name: "Category" })).toHaveProperty("value", "Data");
  expect(names()).toEqual(["Tide alerts", "Fuel ledger", "Cargo scans"]);
  await user.type(screen.getByRole("searchbox", { name: "Search projects" }), "fuel");
  expect(names()).toEqual(["Fuel ledger"]);
  // The tool shows every project again, so that what it selects can be seen.
  await user.click(screen.getByRole("button", { name: "Pick the ones that are paused" }));
  expect(names()).toHaveLength(8);
  expect(screen.getByRole("checkbox", { name: "Fuel ledger" }).getAttribute("aria-checked")).toBe("true");
  expect(screen.getByRole("checkbox", { name: "Radio log" }).getAttribute("aria-checked")).toBe("true");
  const log = within(screen.getByRole("region", { name: "Activity" }));
  expect(log.getAllByText("Simulated agent")).toHaveLength(2);
});

it("archives what is in view, says so and keeps the keyboard's place", async () => {
  const user = userEvent.setup();
  render(<ExplorerDemo />);
  await user.click(screen.getByRole("checkbox", { name: "Tide alerts" }));
  await user.click(screen.getByRole("checkbox", { name: "Harbour map" }));
  // A filter hides one of the two: it stays selected, and it is not archived.
  await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "Data");
  await user.click(screen.getByRole("button", { name: "Archive" }));
  expect(screen.getByText("1 project archived")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("group", { name: "Projects" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "");
  const row = (name: string) => within(screen.getByRole("rowheader", { name }).closest("tr")!);
  expect(row("Tide alerts").getByText("Archived")).toBeTruthy();
  expect(row("Harbour map").getByText("On track")).toBeTruthy();
  await user.click(screen.getByRole("checkbox", { name: "Tide alerts" }));
  await user.click(screen.getByRole("button", { name: "Restore" }));
  expect(row("Tide alerts").getByText("Late")).toBeTruthy();
});

it("starts over with nothing done and the tools back", async () => {
  const user = userEvent.setup();
  render(<ExplorerDemo />);
  await user.type(screen.getByRole("searchbox", { name: "Search projects" }), "nothing like this");
  expect(screen.getByText("No matching records.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Show me the data projects" }));
  await user.click(screen.getByRole("button", { name: "Start over" }));
  expect(names()).toHaveLength(8);
  expect(screen.getByText("Nothing has run yet.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Show me the data projects" }));
  expect(names()).toHaveLength(3);
});

it("has no second key to start over on a page of the playground", () => {
  render(<ExplorerDemo playground />);
  expect(screen.queryByRole("button", { name: "Start over" })).toBeNull();
});
