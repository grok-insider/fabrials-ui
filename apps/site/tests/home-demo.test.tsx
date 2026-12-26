// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeDemo } from "@/components/demo/home-demo";

afterEach(cleanup);

it("opens on the narrated tour with chapters and subtitles", () => {
  render(<HomeDemo />);
  expect(screen.getByRole("button", { name: "Narrated tour" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("heading", { name: "A better morning" })).toBeTruthy();
  const chapters = screen.getByRole("list", { name: "Chapters" });
  expect(within(chapters).getAllByRole("button")).toHaveLength(5);
  expect(screen.getByRole("group", { name: "Subtitles" }).textContent).toMatch(/Press play/);
  expect(screen.getByRole("button", { name: /Play the tour/ })).toBeTruthy();
});

it("goes to a chapter, with the shop and the agent as they are by then", async () => {
  const user = userEvent.setup();
  render(<HomeDemo />);
  const last = screen.getByRole("button", { name: "Chapter 5: Review it" });
  last.focus();
  await user.keyboard("{Enter}");
  expect(last.getAttribute("aria-current")).toBe("step");
  // The bars read their place from here, and not from a render in every frame.
  expect(screen.getByRole("list", { name: "Chapters" }).style.getPropertyValue("--time")).toBe("43.4");
  expect(screen.getByRole("heading", { name: "Review it" })).toBeTruthy();
  expect(screen.getByText("Chosen")).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "Your selection" })).getByText("€1,314")).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "Inside the agent" })).getAllByRole("listitem")).toHaveLength(3);
});

it("leaves the shop to the visitor, with its tools", async () => {
  const user = userEvent.setup();
  render(<HomeDemo />);
  await user.click(screen.getByRole("button", { name: "Try it yourself" }));
  const agent = within(screen.getByRole("region", { name: "Ask an agent" }));
  await user.click(agent.getByText("Call a tool yourself"));
  expect(agent.getAllByRole("option", { name: /coffee/ })).toHaveLength(2);
  await user.click(agent.getByRole("button", { name: "Run tool" }));
  expect(screen.getByText("Studio Dual fits your setup.")).toBeTruthy();
  // Choosing a machine brings the two tools for what is in the cart.
  await user.click(screen.getByRole("button", { name: "Choose Studio Dual" }));
  expect(agent.getAllByRole("option", { name: /coffee/ })).toHaveLength(4);
});
