import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Sidebar,
  SidebarClose,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSearch,
  SidebarTrigger,
  useIsMobile,
  useMediaQuery,
} from "../../packages/ui/src/index";
import { declared, family, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const own = styleRules(family("ui", "sidebar"));
const source = readFileSync(new URL("../../packages/ui/src/sidebar.tsx", import.meta.url), "utf8");

function Probe() {
  return (
    <span data-mobile={String(useIsMobile())} data-narrow={String(useMediaQuery("(max-width: 10px)"))} data-wide={String(useMediaQuery("(min-width: 10px)", true))} />
  );
}

test("the media hooks answer the server value on the server: false, or what the caller says", () => {
  const html = renderToStaticMarkup(<Probe />);
  assert.match(html, /data-mobile="false"/);
  assert.match(html, /data-narrow="false"/);
  assert.match(html, /data-wide="true"/);
});

function Shell({ side, open = true }: { side?: "start" | "end"; open?: boolean }) {
  return (
    <SidebarProvider defaultOpen={open} navigationKey="/inbox">
      <Sidebar aria-label="Projects" collapsible="icon" id="projects" side={side}>
        <SidebarHeader>
          <SidebarClose />
          <SidebarSearch aria-label="Search projects" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive tooltip="Inbox">
                <span>Inbox</span>
              </SidebarMenuButton>
              <SidebarMenuAction aria-label="More for Inbox" />
              <SidebarMenuBadge>12</SidebarMenuBadge>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarTrigger />
    </SidebarProvider>
  );
}

test("markup: the side is on the sidebar, the host's attributes on what holds the rows, and every part has its slot", () => {
  const html = renderToStaticMarkup(<Shell side="end" />);
  assert.match(html, /<div[^>]*class="fui-sidebar-wrapper"/);
  assert.match(html, /class="fui-sidebar group peer"[^>]*data-side="end"/);
  assert.match(html, /<div[^>]*data-slot="sidebar-container"[^>]*id="projects"/);
  assert.match(html, /<li[^>]*class="fui-sidebar-menu-item"/);
  assert.match(html.match(/<button[^>]*class="fui-sidebar-menu-button"[^>]*>/)![0], / aria-current="page"/);
  // The close key belongs to the phone's sheet: on the desktop (and on the server) it draws nothing.
  assert.doesNotMatch(html, /sidebar-close/);
  const search = html.match(/<input[^>]*data-slot="sidebar-search"[^>]*>/)![0];
  assert.match(search, /type="search"/);
  assert.match(search, /dir="auto"/);
  assert.match(search, /aria-label="Search projects"/);
  assert.match(html, /class="fui-search-input fui-sidebar-search"[^>]*data-size="sm"/);
  assert.match(html, /<svg[^>]*class="[^"]*fui-sidebar-trigger-icon/);
});

test("folding changes no row: the same element, and the same markup but for the state of the frame", () => {
  const row = (html: string) => html.match(/<button[^>]*class="fui-sidebar-menu-button"[\s\S]*?<\/button>/)![0];
  assert.equal(row(renderToStaticMarkup(<Shell />)), row(renderToStaticMarkup(<Shell open={false} />)));
});

test("a row that is off stays off where it has a tooltip", () => {
  const row = (collapsible: "icon" | "offcanvas") =>
    renderToStaticMarkup(
      <SidebarProvider>
        <Sidebar aria-label="Projects" collapsible={collapsible}>
          <SidebarMenuButton disabled tooltip="Members">
            <span>Members</span>
          </SidebarMenuButton>
        </Sidebar>
      </SidebarProvider>,
    ).match(/<button[^>]*class="fui-sidebar-menu-button"[^>]*>/)![0];
  for (const kind of ["icon", "offcanvas"] as const) assert.match(row(kind), / disabled=""/, kind);
});

test("an item of a sub menu is an item: its action and its count stand on its own row", () => {
  const html = renderToStaticMarkup(
    <SidebarMenuSub>
      <SidebarMenuSubItem />
    </SidebarMenuSub>,
  );
  assert.match(html, /<li data-slot="sidebar-menu-sub-item"[^>]*class="fui-sidebar-menu-item fui-sidebar-menu-sub-item"/);
});

test("the provider imports no router: the page's own value closes the phone's sheet", () => {
  assert.doesNotMatch(source, /from "next|react-router|usePathname/);
});

test("the focus ring is drawn inside every row and both action keys, where the scroll area cannot clip it", () => {
  for (const part of ["menu-button", "menu-sub-button", "menu-action", "group-action", "group-label"])
    assert.equal(declared(styles, `.fui-sidebar-${part}:focus-visible`)["outline-offset"], "-2px", part);
  assert.deepEqual(declared(styles, '.fui-sidebar-menu-button[data-size="touch"]:focus-visible'), {
    "outline-color": "transparent",
    "outline-offset": "calc(-1 * (var(--fui-sidebar-inset) + 2px))",
    "box-shadow": "inset 0 0 0 2px var(--fui-focus)",
  });
});

test("the action and the floating count are centred on the row, whatever its height, at the inline end", () => {
  const item = declared(styles, ".fui-sidebar-menu-item");
  assert.equal(item.position, "relative");
  assert.equal(item.display, "grid");
  assert.equal(item["grid-template-columns"], "minmax(0, 1fr)");
  const action = declared(styles, ".fui-sidebar-menu-action");
  const count = declared(styles, ".fui-sidebar-menu-item > .fui-sidebar-menu-badge");
  for (const part of [action, count]) {
    assert.equal(part.position, "absolute");
    assert.equal(part["grid-area"], "1 / 1 / 2 / 2");
  }
  assert.equal(action.top, "calc(50% - 0.625rem)");
  // The count ends where a count inside a row does: at the row's own padding.
  assert.equal(count["inset-block"], "0");
  assert.equal(count["inset-inline-end"], "var(--fui-space-2)");
  assert.equal(declared(styles, ".fui-sidebar-menu-button").padding, "0 var(--fui-space-2)");
  // Under a finger both action keys have a 44 px target, centred on them.
  for (const selector of [".fui-sidebar-menu-action::after", ".fui-sidebar-group-action::after"])
    assert.equal(declared(styles, selector, "(pointer: coarse)").inset, "calc((100% - var(--fui-control-height-lg)) / 2)", selector);
});

test("the far edge is said once for the container, its line and the rail, and nothing else is physical", () => {
  const end = ':is([data-side="end"], [data-side="right"]:dir(ltr), [data-side="left"]:dir(rtl))';
  assert.equal(declared(styles, ".fui-sidebar-container")["inset-inline"], "0 auto");
  assert.equal(declared(styles, `.fui-sidebar${end} .fui-sidebar-container`)["inset-inline"], "auto 0");
  assert.equal(declared(styles, '.fui-sidebar[data-variant="sidebar"] .fui-sidebar-container')["border-inline-end-width"], "1px");
  assert.equal(declared(styles, `.fui-sidebar[data-variant="sidebar"]${end} .fui-sidebar-container`)["border-inline-width"], "1px 0");
  assert.equal(declared(styles, ".fui-sidebar-rail")["inset-inline"], "auto -0.5rem");
  assert.equal(declared(styles, `.fui-sidebar${end} .fui-sidebar-rail`)["inset-inline"], "-0.5rem auto");
  const physical = own.filter((rule) => rule.declarations.some(([property]) => /^((margin|padding|border)-)?(left|right)(-|$)/.test(property)));
  assert.deepEqual(physical.flatMap((rule) => rule.selectors), []);
});

test("folded away, the sidebar is not in the page for anybody; the rail that brings it back is", () => {
  const away = '.fui-sidebar[data-collapsible="offcanvas"]';
  assert.equal(declared(styles, `${away} .fui-sidebar-container`).visibility, "hidden");
  assert.equal(declared(styles, `${away} .fui-sidebar-gap`).width, "0");
  assert.equal(declared(styles, `${away} .fui-sidebar-rail`).visibility, "visible");
});

test("the current row is one sign, a fill: the host may colour it and ask for a bar, and forced colours always show the bar", () => {
  const current = ".fui-sidebar-menu-button[data-active]";
  const row = declared(styles, current);
  assert.deepEqual(row, { "background-color": "var(--fui-sidebar-active)", color: "var(--fui-sidebar-active-ink, var(--sidebar-accent-foreground))" });
  assert.equal(
    declared(styles, `${current} svg:first-child`).color,
    "var(--fui-sidebar-active-icon, var(--fui-sidebar-active-ink, var(--sidebar-accent-foreground)))",
  );
  // A pointer fills the row it is on and leaves its icon: the current row is the one whose icon is in ink too.
  assert.ok(!own.some((rule) => rule.selectors.some((selector) => /menu-button:hover .*svg/.test(selector))));
  for (const selector of [current, ".fui-sidebar-menu-sub-button[data-active]"]) {
    assert.equal(declared(styles, `${selector}::before`).background, "var(--fui-sidebar-active-bar, transparent)", selector);
    assert.equal(declared(styles, `${selector}::before`, "(forced-colors: active)").background, "Highlight", selector);
  }
});

test("only the frame, a group, a menu and an item ask what is in them: a row that looked at its neighbours would answer every word of a stream", () => {
  const relations = own.flatMap((rule) => rule.selectors).filter((selector) => selector.includes(":has("));
  assert.ok(relations.length > 0);
  for (const selector of relations) assert.match(selector, /^(\.fui-sidebar\[data-collapsible="icon"\] )?\.fui-sidebar-(wrapper|inset|inset-framed|group|menu|menu-item):has\(/, selector);
  // The frame and the inset hold the page, so they only ask for themselves: for what is in them, all of it is asked again.
  for (const selector of relations.filter((selector) => /^\.fui-sidebar-(wrapper|inset)/.test(selector)))
    assert.doesNotMatch(selector.replace(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, ""), /[ >+~]/, selector);
});

test("the sheet's close row, the search and the trigger's icon", () => {
  assert.equal(declared(styles, ".fui-sidebar-sheet-bar")["justify-content"], "flex-end");
  assert.equal(declared(styles, ".fui-sidebar-trigger-icon:dir(rtl)").transform, "scaleX(-1)");
  // The search is a field like the others: it starts where the page's direction says, and the rail of icons has no room for it.
  const search = own.filter((rule) => rule.selectors.some((selector) => selector.includes(".fui-sidebar-search")));
  assert.deepEqual(search.map((rule) => rule.declarations), [[["direction", "inherit"]], [["display", "none"]]]);
});
