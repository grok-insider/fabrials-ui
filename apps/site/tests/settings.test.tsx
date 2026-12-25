// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsDemo } from "@/components/playground/settings";
afterEach(cleanup);

it("counts what is not saved, says what is wrong where it is, and saves the rest", async () => {
  const user = userEvent.setup();
  render(<SettingsDemo />);
  const name = screen.getByRole("textbox", { name: /Name/ });
  const address = screen.getByRole("textbox", { name: /Address/ });
  expect(screen.getByText("Everything is saved")).toBeTruthy();
  await user.click(screen.getByRole("switch", { name: "Somebody joins" }));
  await user.clear(name);
  await user.clear(address);
  await user.type(address, "port");
  expect(screen.getByText("3 changes to save")).toBeTruthy();

  await user.keyboard("{Enter}");
  expect(screen.getByText("Give the workspace a name.")).toBeTruthy();
  expect(document.activeElement).toBe(name);
  await user.keyboard("Pier{Enter}");
  // The server refuses the address, and the person is taken to it.
  expect(await screen.findByText("Another workspace has this address.")).toBeTruthy();
  expect(document.activeElement).toBe(address);
  await user.keyboard("-2");
  expect(screen.queryByText("Another workspace has this address.")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Everything is saved")).toBeTruthy();
});

it("goes back to what was saved, and asks before it deletes", async () => {
  const user = userEvent.setup();
  render(<SettingsDemo />);
  const name = screen.getByRole("textbox", { name: /Name/ });
  await user.type(name, " master");
  await user.click(screen.getByRole("button", { name: "Discard" }));
  expect(name).toHaveProperty("value", "Harbour");
  await user.click(screen.getByRole("button", { name: "Delete workspace" }));
  const question = within(screen.getByRole("alertdialog"));
  await user.click(question.getByRole("button", { name: "Delete workspace" }));
  expect(question.getByText("Tick this first.")).toBeTruthy();
  await user.click(question.getByRole("checkbox"));
  await user.click(question.getByRole("button", { name: "Delete workspace" }));
  await user.click(await screen.findByRole("button", { name: "Bring it back" }));
  expect(screen.getByRole("textbox", { name: /Name/ })).toHaveProperty("value", "Harbour");
});
