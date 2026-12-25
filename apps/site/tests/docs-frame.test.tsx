// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { useRef } from "react";
import Link from "next/link";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let path = "/";
const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => router }));

const { DocsFrame } = await import("@/components/docs/docs-frame");
const { DocsNavPreview } = await import("@/components/docs/docs-nav-preview");
const { DocsSearchDialog } = await import("@/components/docs/docs-search-dialog");
const { ComponentIndex } = await import("@/components/component-index");
const { ComponentPreview } = await import("@/components/component-preview");
const { Scenario } = await import("@/components/playground/scenario");
const { SiteHeader } = await import("@/components/site-header");
const { SiteProviders } = await import("@/components/site-providers");
const { componentSections, docsNeighbours, docsRoots, playgroundRoots } = await import("@/lib/docs-nav");
const { scenarios } = await import("@/lib/scenarios");

// jsdom has no layout to observe: here everything is near.
class Observer {
  constructor(private report: (entries: object[]) => void) {}
  observe(target: Element) {
    if (target.matches(".docs-index-stage")) this.report([{ target, isIntersecting: true }]);
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.location.hash = "";
});

// The same element means the same scroll position, and the same focus.
it("keeps the list of pages mounted, and shows the list that holds the page", () => {
  path = "/components";
  const page = (title: string) => (
    <DocsFrame roots={docsRoots}>
      <h1>{title}</h1>
    </DocsFrame>
  );
  const { rerender } = render(page("Components"));
  const sidebar = screen.getByRole("complementary", { name: "Documentation sidebar" });
  expect(within(sidebar).getByRole("link", { current: "page" }).textContent).toBe("All components");

  path = "/docs/checkbox";
  rerender(page("Checkbox"));
  expect(screen.getByRole("complementary", { name: "Documentation sidebar" })).toBe(sidebar);
  expect(within(sidebar).getByRole("link", { current: "page" }).textContent).toBe("Checkbox");
  expect(within(sidebar).getByRole("navigation", { name: "Components" })).toBeTruthy();

  path = "/docs/webmcp";
  rerender(page("WebMCP integration"));
  const guides = within(sidebar).getByRole("navigation", { name: "Guides" });
  expect(within(guides).getAllByRole("link")).toHaveLength(docsRoots[0]!.groups[0]!.pages.length);
  expect(within(sidebar).queryByRole("link", { name: "Checkbox" })).toBeNull();
});

it("says which part of the site a page belongs to, once", () => {
  const parts = { "/docs/introduction": "Documentation", "/docs/webmcp": "Documentation", "/docs/design": "Design", "/components": "Components", "/docs/checkbox": "Components", "/docs/webmcp-provider": "Components", "/playground/console": "Playground" };
  const header = (
    <SiteProviders>
      <SiteHeader />
    </SiteProviders>
  );
  for (const [address, part] of Object.entries(parts)) {
    path = address;
    render(header);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(navigation).getAllByRole("link", { current: "page" }).map((link) => link.textContent), address).toEqual([part]);
    cleanup();
  }
  path = "/";
  render(header);
  expect(screen.queryByRole("link", { current: "page" })).toBeNull();
  expect(screen.getByRole("link", { name: "GitHub" }).getAttribute("href")).toBe("https://github.com/grok-insider/fabrials-ui");
});

it("Ctrl K opens the search from anywhere, a field included", async () => {
  const user = userEvent.setup();
  Element.prototype.scrollIntoView ??= () => {};
  render(
    <SiteProviders>
      <input aria-label="Name" />
    </SiteProviders>,
  );
  await user.click(screen.getByRole("textbox", { name: "Name" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.keyboard("{Control>}k{/Control}");
  expect(await screen.findByRole("dialog", { name: "Search documentation" })).toBeTruthy();
});

it("every page has one place, and its neighbours are the ones beside it in the list", () => {
  const pages = docsRoots.flatMap((root) => root.groups.flatMap((group) => group.pages));
  expect(new Set(pages.map((page) => page.href)).size).toBe(pages.length);
  expect(docsNeighbours("/docs/introduction").previous).toBeUndefined();
  expect(docsNeighbours("/docs/introduction").next?.title).toBe("Installation");
  // A list ends where it ends: the last guide does not lead into the components.
  expect(docsNeighbours(docsRoots[0]!.groups[0]!.pages.at(-1)!.href).next).toBeUndefined();
  expect(playgroundRoots[0]!.groups.flatMap((group) => group.pages)).toHaveLength(scenarios.length);
});

function PreviewedList() {
  const list = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={list}>
        <ul>
          <li>
            <Link href="/docs/webmcp">WebMCP integration</Link>
          </li>
        </ul>
        <ul aria-label="Controls">
          <li>
            <Link href="/docs/button">Button</Link>
          </li>
        </ul>
      </div>
      <DocsNavPreview list={list} />
    </>
  );
}

it("a mouse that rests on a component sees it, and nobody else is told", async () => {
  vi.useFakeTimers();
  render(<PreviewedList />);
  const shown = () => document.querySelector(".docs-nav-preview");
  const rest = (name: string, pointerType: string, time = 120) => {
    fireEvent(screen.getByRole("link", { name }), Object.assign(new MouseEvent("pointerover", { bubbles: true }), { pointerType }));
    act(() => vi.advanceTimersByTime(time));
  };
  rest("Button", "touch");
  expect(shown()).toBeNull();
  rest("Button", "mouse", 60);
  expect(shown()).toBeNull();
  rest("Button", "mouse");
  // The miniatures of its group load with the first one that is looked at.
  await vi.waitFor(() => expect(shown()?.querySelector("button")).toBeTruthy());
  expect(shown()?.getAttribute("aria-hidden")).toBe("true");
  expect(shown()?.hasAttribute("inert")).toBe(true);
  // A guide has no miniature.
  rest("WebMCP integration", "mouse");
  expect(shown()).toBeNull();
  rest("Button", "mouse");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(shown()).toBeNull();
});

it("a preview is shown as its skeleton from a switch that says so", async () => {
  const user = userEvent.setup();
  const { container } = render(<ComponentPreview slug="stat" source="Numbers and charts" code="<Stat />" />);
  const stage = container.querySelector(".docs-preview-stage > .fui-loading")!;
  expect(stage.hasAttribute("data-fui-loading")).toBe(false);
  await user.click(screen.getByRole("switch", { name: "Loading state" }));
  expect(stage.hasAttribute("data-fui-loading")).toBe(true);
  await user.click(screen.getByRole("tab", { name: "Code" }));
  expect(screen.getByRole("tabpanel").textContent).toContain("Stat");
});

it("a search narrows the index, says how many are left, and can be cleared", async () => {
  const user = userEvent.setup();
  const { container } = render(<ComponentIndex sections={componentSections} />);
  // Its own status: a specimen that can speak also puts the page's live regions at the end of the body.
  const count = () => within(container).getByRole("status").textContent;
  const every = componentSections.flatMap((section) => section.items).length;
  expect(count()).toBe(`${every} components`);
  const search = screen.getByRole("searchbox", { name: "Search components" });
  await user.type(search, "corner marks");
  expect(count()).toBe("1 component");
  expect(screen.getByRole("link", { name: "Corner marks" })).toBeTruthy();
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  await user.clear(search);
  await user.type(search, "nothing is called this");
  await user.click(screen.getByRole("button", { name: "Clear the search" }));
  expect(count()).toBe(`${every} components`);
});

// A miniature is the component itself: a list or a paragraph in it is not the index's.
it("the rules of the index of components stop at its tiles", async () => {
  const { container } = render(<ComponentIndex sections={componentSections} />);
  const every = componentSections.flatMap((section) => section.items).length;
  await waitFor(() => expect(container.querySelectorAll(".docs-specimen")).toHaveLength(every), { timeout: 10_000 });
  const selectors = (readFileSync("components/docs/docs.css", "utf8").match(/^\s*\.docs-index [^{,:]+/gm) ?? []).map((selector) => selector.trim());
  expect(selectors).toContain(".docs-index > ul > li");
  for (const selector of selectors) {
    const reached = [...document.querySelectorAll(selector)].filter((node) => node.closest(".docs-index-stage"));
    expect(reached.map((node) => node.className), selector).toEqual([]);
  }
});

it("the search offers the guides, asks for the pages once, and Enter goes to the one that is found", async () => {
  const user = userEvent.setup();
  const button = { title: "Button", href: "/docs/button", place: "Controls", names: ["buttonVariants"], text: "A native button." };
  const fetched = vi.fn().mockRejectedValueOnce(new Error("offline")).mockImplementation(async () => Response.json([button]));
  vi.stubGlobal("fetch", fetched);
  Element.prototype.scrollIntoView ??= () => {};
  const close = vi.fn();
  const field = () => screen.getByRole("combobox", { name: "Search documentation" });

  const { rerender } = render(<DocsSearchDialog open onOpenChange={close} />);
  expect(await screen.findByRole("option", { name: /^Installation/ })).toBeTruthy();
  await user.type(field(), "variants");
  expect(await screen.findByText(/did not load/)).toBeTruthy();

  rerender(<DocsSearchDialog open={false} onOpenChange={close} />);
  rerender(<DocsSearchDialog open onOpenChange={close} />);
  const found = await screen.findByRole("option", { name: /^Button/ });
  expect(found.querySelector("mark")?.textContent).toBe("Variants");
  await user.type(field(), "x");
  expect(await screen.findByText("No page has these words.")).toBeTruthy();
  await user.keyboard("{Backspace}");
  await user.keyboard("{Enter}");
  expect(router.push).toHaveBeenCalledWith("/docs/button");
  expect(close).toHaveBeenCalledWith(false);
  expect(fetched.mock.calls).toEqual([["/search.json"], ["/search.json"]]);
});

it("a scenario starts again from nothing, and an address of before 0.14 finds its page", async () => {
  const user = userEvent.setup();
  render(<Scenario slug="travel" title="Travel planner" description="Stays side by side." />);
  await user.click(await screen.findByRole("button", { name: "Shortlist Garden Loft" }));
  expect(screen.getByText("On your list: Garden Loft.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Start over" }));
  expect(await screen.findByText("Your list is empty.")).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
  cleanup();

  window.location.hash = "#travel";
  render(<Scenario slug="agent-workbench" title="An agent at work" description="One question." />);
  expect(router.replace).toHaveBeenCalledWith("/playground/travel");
});
