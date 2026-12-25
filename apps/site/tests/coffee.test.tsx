// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CoffeeDemo } from "@/components/coffee-demo";
import { coffeeNote } from "@/components/demo/coffee-rows";
import { coffeeMatch, compareCoffee } from "@/lib/coffee-demo";
afterEach(cleanup);
it("keeps one cart for the person and the agent, and leaves the last word to the person", async () => {
  const user = userEvent.setup();
  render(<CoffeeDemo />);
  const table = within(screen.getByRole("table", { name: "Coffee machines" }));
  expect(table.queryByText("Best fit")).toBeNull();
  // Nothing is in the cart, so there are no tools for what is in it, and the request says what it waits for.
  const filter = screen.getByRole("button", { name: /^Add a water filter/ });
  expect(filter).toHaveProperty("disabled", true);
  expect(filter.textContent).toContain("Once there is a machine in the cart");

  await user.click(screen.getByRole("button", { name: "Compare" }));
  expect(table.getByRole("columnheader", { name: /Studio Dual.*Best fit/ })).toBeTruthy();
  expect(screen.getByText("Studio Dual fits your setup.")).toBeTruthy();
  expect(table.getByText("9 cm too wide")).toBeTruthy();

  const cart = within(screen.getByRole("region", { name: "Your selection" }));
  await user.click(screen.getByRole("button", { name: "I'll take the Studio Dual" }));
  expect(screen.getByRole("button", { name: "Choose Studio Dual" }).getAttribute("aria-pressed")).toBe("true");
  await user.click(screen.getByRole("button", { name: "Add a water filter" }));
  expect(cart.getByText("Total €1,314")).toBeTruthy();
  await user.click(cart.getByRole("checkbox", { name: "Water filter, €24" }));
  expect(cart.getByText("Total €1,290")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Let me check it before you save it" }));
  const review = within(screen.getByRole("alertdialog"));
  expect(review.getByText("Studio Dual, €1,290")).toBeTruthy();
  await user.click(review.getByRole("button", { name: "Save selection" }));
  expect(cart.getByText("Saved on this page")).toBeTruthy();
  // Another choice is not saved until it is reviewed.
  await user.click(screen.getByRole("button", { name: "Choose Nomad Lever" }));
  expect(cart.queryByText("Saved on this page")).toBeNull();
});
it("recommends only a machine that meets all three requirements", () => {
  expect(coffeeMatch(32, "58 mm")?.id).toBe("studio");
  // Each other machine misses something different.
  const misses = Object.fromEntries(
    compareCoffee(32, "58 mm").map((p) => [p.id, [!p.fits && "width", !p.compatible && "fitting", !p.milk && "milk"].filter(Boolean)]),
  );
  expect(misses).toEqual({
    lever: ["fitting", "milk"],
    solo: ["milk"],
    studio: [],
    atelier: ["width", "fitting"],
    twin: ["width"],
  });
  expect(coffeeMatch(28, "58 mm")).toBeUndefined();
  expect(coffeeMatch(40, "54 mm")?.id).toBe("atelier");
  expect(coffeeMatch(46, "58 mm")?.id).toBe("studio");
});
it("says which machines come close when none is right", () => {
  const note = (width: number, fitting: string) => render(<p>{coffeeNote({ width, fitting })}</p>).container.textContent;
  expect(note(28, "58 mm")).toBe("No machine meets all three needs. Studio Solo, Studio Dual and Barista Twin miss only one.");
  expect(note(25, "58 mm")).toBe("No machine meets all three needs. Studio Dual and Barista Twin miss only one.");
  expect(note(20, "54 mm")).toBe("No machine meets all three needs. Atelier Pro misses only one.");
});
