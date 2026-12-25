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
  SidebarProvider,
  SidebarRail,
  SidebarSearch,
  SidebarTrigger,
  useIsMobile,
  useMediaQuery,
} from "../../packages/ui/src/index";
import { sidebarEdge, sidebarTooltipSide } from "../../packages/ui/src/sidebar-side";
import { declared, family, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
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
  const hook = readFileSync(new URL("../../packages/ui/src/use-media-query.ts", import.meta.url), "utf8");
  assert.match(hook, /useSyncExternalStore\(/);
  assert.match(hook, /\(max-width: \$\{breakpoint - 1\}px\)/);
  // The sidebar reads the same hook: no effect that flips a state after the first paint.
  assert.match(source, /import \{ useIsMobile \} from "\.\/use-media-query"/);
  assert.doesNotMatch(source, /matchMedia/);
});

test("a sidebar's edge: left and right are physical, start and end follow the direction, and the tooltip opens away from it", () => {
  assert.deepEqual(
    (["left", "right", "start", "end"] as const).map((side) => [sidebarEdge(side, "ltr"), sidebarEdge(side, "rtl")]),
    [["left", "left"], ["right", "right"], ["left", "right"], ["right", "left"]],
  );
  assert.deepEqual(
    (["left", "right", "start", "end"] as const).map((side) => [sidebarTooltipSide(side, "ltr"), sidebarTooltipSide(side, "rtl")]),
    [["right", "right"], ["left", "left"], ["right", "left"], ["left", "right"]],
  );
  assert.equal(sidebarTooltipSide("left"), "right");
  assert.match(source, /side=\{sidebarTooltipSide\(place\?\.side \?\? "left", direction\)\}/);
  assert.doesNotMatch(source, /side="right"/);
});

test("markup: the side is on the sidebar and its container, the Tailwind marker classes are gone, the new parts have their slots", () => {
  const html = renderToStaticMarkup(
    <SidebarProvider navigationKey="/inbox">
      <Sidebar side="end" collapsible="icon">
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
    </SidebarProvider>,
  );
  assert.match(html, /<div[^>]*class="fui-sidebar-wrapper"/);
  assert.match(html, /class="fui-sidebar group peer"[^>]*data-side="end"/);
  assert.match(html, /data-slot="sidebar-container"[^>]*data-side="end"|data-side="end"[^>]*class="fui-sidebar-container"/);
  assert.match(html, /<li[^>]*class="fui-sidebar-menu-item"/);
  assert.match(html, /class="fui-sidebar-menu-button"/);
  assert.doesNotMatch(html, /group\/|peer\//);
  assert.doesNotMatch(source, /group\/|peer\//);
  // The close key belongs to the phone sheet: on the desktop (and on the server) it draws nothing.
  assert.doesNotMatch(html, /sidebar-close/);
  const search = html.match(/<input[^>]*data-slot="sidebar-search"[^>]*>/)![0];
  assert.match(search, /type="search"/);
  assert.match(search, /dir="auto"/);
  assert.match(search, /aria-label="Search projects"/);
  assert.match(html, /class="fui-search-input fui-sidebar-search"[^>]*data-size="sm"/);
  assert.match(html, /<svg[^>]*class="[^"]*fui-sidebar-trigger-icon/);
});

test("the provider closes the phone sheet when the navigation key changes, and imports no router", () => {
  assert.match(source, /navigationKey\?: unknown;/);
  assert.match(source, /if \(!Object\.is\(seenNavigationKey, navigationKey\)\) \{\s*setSeenNavigationKey\(navigationKey\);\s*setOpenMobile\(false\);/);
  assert.doesNotMatch(source, /from "next|react-router|usePathname/);
  // The sheet's close key: a part for the header, or a default one in its own row; off unless asked for.
  assert.match(source, /sheetCloseButton = false/);
  assert.match(source, /if \(!place\?\.sheet\) return null;/);
  assert.match(source, /label=\{label \?\? place\.closeLabel\}/);
  assert.match(source, /const defaultCloseLabel = "Close navigation";/);
});

test("the focus ring is drawn inside every row and both action keys, where the scroll area cannot clip it", () => {
  for (const part of ["menu-button", "menu-sub-button", "menu-action", "group-action", "group-label"])
    assert.equal(declared(styles, `.fui-sidebar-${part}:focus-visible`)["outline-offset"], "-2px", part);
  assert.equal(declared(styles, '.fui-sidebar-menu-button[data-size="touch"]:focus-visible')["outline-offset"], "calc(-1 * (var(--fui-sidebar-inset) + 2px))");
});

test("the action and the floating count are centred on the row, whatever its height, at the inline end", () => {
  const item = declared(styles, ".fui-sidebar-menu-item");
  assert.equal(item.position, "relative");
  assert.equal(item.display, "grid");
  assert.equal(item["grid-template-columns"], "minmax(0, 1fr)");
  for (const selector of [".fui-sidebar-menu-action", ".fui-sidebar-menu-badge"]) {
    const part = declared(styles, selector);
    assert.equal(part.position, "absolute", selector);
    assert.equal(part["grid-area"], "1 / 1 / 2 / 2", selector);
    assert.equal(part.top, "calc(50% - 0.625rem)", selector);
    assert.equal(part["inset-inline-end"], "var(--fui-space-1)", selector);
  }
  assert.equal(declared(styles, ".fui-sidebar-group-action")["inset-inline-end"], "var(--fui-space-4)");
  // The per-size offsets are gone with the fixed top.
  assert.doesNotMatch(styles, /\.fui-sidebar-menu-button\[data-size="(sm|lg)"\] ~ \.fui-sidebar-menu-action/);
  // Under a finger both action keys have a 44 px target, centred on them.
  for (const selector of [".fui-sidebar-menu-action::after", ".fui-sidebar-group-action::after"])
    assert.equal(declared(styles, selector, "(pointer: coarse)").inset, "calc((100% - var(--fui-control-height-lg)) / 2)", selector);
});

test("every side has its edge, border, off-canvas offset and rail; the sidebar family has no physical inset left but the two physical sides", () => {
  const container = (side: string) => `.fui-sidebar-container[data-side="${side}"]`;
  const bordered = '.fui-sidebar[data-variant="sidebar"]';
  const away = '.fui-sidebar[data-collapsible="offcanvas"]';
  for (const [selector, property, value] of [
    [container("start"), "inset-inline-start", "0"],
    [container("end"), "inset-inline-end", "0"],
    [`${bordered} ${container("start")}`, "border-inline-end", "1px solid var(--sidebar-border)"],
    [`${bordered} ${container("end")}`, "border-inline-start", "1px solid var(--sidebar-border)"],
    // A physical side keeps its border on the inner edge in a right-to-left page too.
    [`${bordered} ${container("left")}`, "border-right", "1px solid var(--sidebar-border)"],
    [`${bordered} ${container("right")}`, "border-left", "1px solid var(--sidebar-border)"],
    [`${away} ${container("start")}`, "inset-inline-start", "calc(var(--sidebar-width) * -1)"],
    [`${away} ${container("end")}`, "inset-inline-end", "calc(var(--sidebar-width) * -1)"],
    [".fui-sidebar-rail", "inset-inline-end", "-0.5rem"],
    ['.fui-sidebar[data-side="end"] .fui-sidebar-rail', "inset-inline", "-0.5rem auto"],
    ['.fui-sidebar[data-side="left"] .fui-sidebar-rail', "right", "-0.5rem"],
    ['.fui-sidebar[data-side="right"] .fui-sidebar-rail', "left", "-0.5rem"],
    [".fui-sidebar-menu-sub", "margin-inline-start", "1.125rem"],
    [".fui-sidebar-menu-sub", "padding-inline-start", "0.625rem"],
  ] as const)
    assert.equal(declared(styles, selector)[property], value, `${selector} ${property}`);
  // The whole family file: every rule in it is the sidebar's own.
  const physical = styleRules(family("ui", "sidebar"))
    .filter((rule) => rule.declarations.some(([property]) => /^((margin|padding|border)-)?(left|right)$/.test(property)))
    .flatMap((rule) => rule.selectors);
  assert.deepEqual(physical, [
    container("left"),
    container("right"),
    `${bordered} ${container("left")}`,
    `${bordered} ${container("right")}`,
    `${away} ${container("left")}`,
    `${away} ${container("right")}`,
    '.fui-sidebar[data-side="left"] .fui-sidebar-rail',
    '.fui-sidebar[data-side="right"] .fui-sidebar-rail',
    ".fui-sidebar-rail::after",
  ]);
});

test("the current row reads four tokens whose fallbacks are what it has always drawn; forced colors shows the bar whatever the token says", () => {
  const current = ".fui-sidebar-menu-button[data-active]";
  const touch = '.fui-sidebar-menu-button[data-size="touch"][data-active]';
  const row = declared(styles, current);
  assert.equal(row.background, "var(--fui-sidebar-active)");
  assert.equal(row["box-shadow"], "var(--fui-sidebar-active-shadow, var(--fui-shadow-xs), var(--fui-highlight))");
  assert.equal(row.color, "var(--fui-sidebar-active-ink, var(--sidebar-accent-foreground))");
  assert.equal(declared(styles, `${current} svg`).color, "var(--fui-sidebar-active-icon, var(--fui-sidebar-active-ink, var(--sidebar-accent-foreground)))");
  assert.equal(declared(styles, `${current}::before`).background, "var(--fui-sidebar-active-bar, var(--brand-ink))");
  assert.equal(
    declared(styles, touch)["box-shadow"],
    "var(--fui-sidebar-active-shadow, inset 0 0 0 1px color-mix(in oklab, var(--foreground) 7%, transparent), var(--fui-highlight))",
  );
  assert.equal(declared(styles, `${touch} svg`).color, "var(--fui-sidebar-active-icon, var(--muted-foreground))");
  assert.equal(declared(styles, `${current}::before`, "(forced-colors: active)").background, "Highlight");
});

test("the sheet's close row, the search and the trigger's icon", () => {
  assert.equal(declared(styles, ".fui-sidebar-sheet-bar")["justify-content"], "flex-end");
  const search = declared(styles, ".fui-sidebar-search .fui-input");
  assert.equal(search.background, "var(--background)");
  assert.equal(search["box-shadow"], "none");
  assert.equal(declared(styles, '.fui-sidebar[data-collapsible="icon"] .fui-sidebar-search').display, "none");
  assert.equal(declared(styles, ".fui-sidebar-trigger-icon:dir(rtl)").transform, "scaleX(-1)");
});
