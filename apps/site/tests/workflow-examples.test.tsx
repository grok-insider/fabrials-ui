// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OnboardingExample } from "@/components/playground/onboarding";
import { BookingDemo } from "@/components/playground/reservation";
import { SupportExample } from "@/components/playground/support";
import { TravelExample } from "@/components/playground/travel";
afterEach(cleanup);

it("finds quiet stays within the budget, and keeps one list for the person and the agent", async () => {
  const user = userEvent.setup();
  render(<TravelExample />);
  await user.click(screen.getByRole("button", { name: /Somewhere quiet/ }));
  expect(screen.getByText("Canal House is the cheapest that fits, at €160 a night.")).toBeTruthy();
  expect(screen.getByRole("checkbox", { name: "Only quiet stays" }).getAttribute("aria-checked")).toBe("true");
  await user.click(screen.getByRole("button", { name: "Put Canal House on my list" }));
  await user.click(screen.getByRole("button", { name: "Shortlist Garden Loft" }));
  expect(screen.getByText("On your list: Canal House, Garden Loft.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Shortlist Canal House" }));
  expect(screen.getByText("On your list: Garden Loft.")).toBeTruthy();
});

it("goes through the tickets with the arrows and resolves one only when a person says so", async () => {
  // jsdom has no layout, so it has nothing to scroll.
  Element.prototype.scrollIntoView = () => {};
  const user = userEvent.setup();
  render(<SupportExample />);
  await user.click(screen.getByRole("option", { name: /Unable to sign in/ }));
  await user.keyboard("{ArrowDown}");
  expect(screen.getByRole("region", { name: "Ticket SUP-105" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "What is urgent?" }));
  expect(screen.queryByText("Invoice address update")).toBeNull();
  const ask = screen.getByRole("button", { name: "Close the ticket about signing in" });
  await user.click(ask);
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText("0 of 3 resolved")).toBeTruthy();
  await user.click(ask);
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Resolve ticket" }));
  expect(screen.getByText("1 of 3 resolved")).toBeTruthy();
  // The ticket is done, and the tool says so instead of asking again.
  await user.click(ask);
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.getByText("SUP-104 is already resolved.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Open it again" }));
  expect(screen.getByText("0 of 3 resolved")).toBeTruthy();
});

it("asks for a name, and leaves the last step to the person", async () => {
  const user = userEvent.setup();
  render(<OnboardingExample />);
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByRole("alert").textContent).toContain("Give your workspace a name.");
  await user.click(screen.getByRole("button", { name: /A workspace for Kestrel Systems/ }));
  expect(screen.getByText("Step 3 of 3")).toBeTruthy();
  expect(screen.getByText("fabrials.app/kestrel-systems")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Keep our data in India" }));
  const review = within(screen.getByRole("region", { name: "Review Step 3 of 3" }));
  expect(review.getByText("Mumbai")).toBeTruthy();
  expect(review.getByText("Kestrel Systems")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Create workspace" }));
  const done = screen.getByText("Kestrel Systems is ready").closest<HTMLElement>("[role=status]")!;
  expect(document.activeElement).toBe(done);
  await user.click(within(done).getByRole("button", { name: "Change it" }));
  expect(screen.getByRole("textbox", { name: /Workspace name/ })).toHaveProperty("value", "Kestrel Systems");
});

it("checks a reservation the same way for a person and for an agent", async () => {
  const user = userEvent.setup();
  render(<BookingDemo />);
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByRole("alert").textContent).toContain("Choose the day you arrive");
  await user.click(screen.getByRole("button", { name: "The same, but last week" }));
  expect(screen.getByText("Step 1 of 3")).toBeTruthy();
  expect(screen.getByText("A stay cannot start before today.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /Four quiet nights/ }));
  expect(screen.getByText("€560 for 4 nights")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Reserve" }));
  expect(screen.getByText("Courtyard room reserved for Alex Morgan")).toBeTruthy();
});

it("runs any tool by hand, with the arguments of a request to begin with", async () => {
  const user = userEvent.setup();
  render(<TravelExample playground />);
  await user.click(screen.getByText("Call a tool yourself"));
  const budget = screen.getByRole("spinbutton", { name: /budget/ });
  expect(budget).toHaveProperty("value", "200");
  await user.clear(budget);
  await user.type(budget, "250");
  await user.click(screen.getByRole("button", { name: "Run tool" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Tool" }), "shortlist_stay");
  await user.selectOptions(screen.getByRole("combobox", { name: /^id/ }), "garden");
  await user.click(screen.getByRole("button", { name: "Run tool" }));
  expect(screen.getByText("On your list: Garden Loft.")).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "Activity" })).getAllByText("Done")).toHaveLength(2);
});
