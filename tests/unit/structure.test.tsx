import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AppHeader,
  AppHeaderAction,
  AppHeaderBrand,
  AppHeaderCaret,
  AppHeaderLabel,
  AppHeaderLink,
  AppHeaderNav,
  AppHeaderPlaceholder,
  BulkActions,
  BulkActionsContent,
  BulkActionsRoot,
  BulkActionsStatus,
  Item,
  ItemActions,
  ItemCheck,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLink,
  ItemSeparator,
  ItemTitle,
  ItemUnread,
  NavSwitcher,
  NavSwitcherTrigger,
  PageHeader,
  ResizableHandle,
  SectionHeader,
  SettingsSection,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  Tabs,
  TabsList,
  TabsTrigger,
} from "../../packages/ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const tokens = readFileSync(new URL("../../packages/ui/src/tokens.css", import.meta.url), "utf8");

// -------------------------------------------------------------------------------- Item

test("items: a group is a ul, an item a li inside it and a div alone, with the state hooks", () => {
  const inside = renderToStaticMarkup(
    <ItemGroup bordered aria-label="Messages">
      <Item stretch current selected unread className="row">
        <ItemContent>
          <ItemTitle render={<h3 />}>
            <ItemUnread />
            <ItemLink href="/m/1" current>Subject</ItemLink>
          </ItemTitle>
          <ItemDescription>Preview</ItemDescription>
        </ItemContent>
        <ItemActions>
          <button type="button">Star</button>
        </ItemActions>
      </Item>
    </ItemGroup>,
  );
  assert.match(inside, /^<ul data-slot="item-group" data-bordered="" class="fui-item-group" aria-label="Messages">/);
  assert.match(inside, /<li class="fui-item row" data-slot="item" data-variant="default" data-current="" data-selected="" data-unread="" data-stretch="">/);
  assert.match(inside, /<h3 class="fui-item-title" data-slot="item-title">/);
  assert.match(inside, /<a class="fui-item-link" data-slot="item-link" aria-current="true" href="\/m\/1">/);
  assert.match(inside, /<span class="fui-status-dot fui-item-unread" data-slot="item-unread" aria-hidden="true">/);
  const alone = renderToStaticMarkup(<Item variant="outline" size="sm">x</Item>);
  assert.match(alone, /^<div class="fui-item" data-slot="item" data-variant="outline" data-size="sm">x<\/div>$/);
  assert.doesNotMatch(alone, /data-current|data-stretch|data-selected|data-unread/);
});

test("items: the link says aria-current as true for a set, page for a page, nothing otherwise", () => {
  const html = (current: boolean | "page" | "true" | undefined) => renderToStaticMarkup(<ItemLink current={current}>x</ItemLink>);
  assert.match(html(true), /aria-current="true"/);
  assert.match(html("page"), /aria-current="page"/);
  assert.doesNotMatch(html(false), /aria-current/);
  assert.doesNotMatch(html(undefined), /aria-current/);
  // A button target for a row that selects instead of navigating.
  assert.match(renderToStaticMarkup(<ItemLink render={<button type="button" aria-pressed="true" />}>x</ItemLink>), /^<button /);
});

test("items: a separator inside a group is an empty hidden li (a separator role is not allowed in a list)", () => {
  assert.match(renderToStaticMarkup(<ItemGroup><ItemSeparator /></ItemGroup>), /<li aria-hidden="true" data-slot="item-separator" class="fui-item-separator">/);
  assert.match(renderToStaticMarkup(<ItemSeparator />), /<div role="separator"/);
  assert.match(renderToStaticMarkup(<ItemCheck>x</ItemCheck>), /^<label class="fui-item-check"/);
});

test("items: the root carries only the row, and the stretched target is the link's own pseudo-element", () => {
  const root = declared(styles, ".fui-item");
  for (const property of Object.keys(root)) assert.doesNotMatch(property, /\b(display|padding|gap|flex|grid)\b/, `the row root must not set ${property}`);
  assert.equal(root["min-block-size"], "var(--fui-control-height-lg)");
  const link = ".fui-item[data-stretch] :is(.fui-item-link, .fui-item-title :is(a, button))";
  const target = declared(styles, `${link}::after`);
  assert.equal(target.position, "absolute");
  assert.equal(target.inset, "0");
  assert.equal(declared(styles, `${link}:focus-visible::after`)["outline-offset"], "-2px");
  assert.equal(declared(styles, `${link}:focus-visible`).outline, "0");
});

test("items: the open row is a fill and a ticked one a tint; without colours a bar marks what has no tick of its own", () => {
  const ticked = ":is([data-selected], :has(.fui-item-check :checked))";
  assert.deepEqual(declared(styles, ".fui-item[data-current]"), { background: "var(--fui-fill)" });
  assert.deepEqual(declared(styles, `.fui-item${ticked}`), { background: "var(--brand-soft)" });
  assert.match(declared(styles, `.fui-item[data-current]${ticked}`).background!, /var\(--foreground\).*var\(--brand-soft\)/);
  const bars = styleRules(styles).filter(({ selectors }) => selectors.some((selector) => /\.fui-(item|listbox-option)\b.*::before$/.test(selector)));
  assert.deepEqual(bars.map(({ selectors, at }) => [selectors, at.includes("@media (forced-colors: active)")]), [
    [[".fui-item:is([data-current], [data-selected]:not(:has(.fui-item-check)))::before"], true],
  ]);
  // An option is drawn by the same rules, so its own say nothing about a state but the keyboard's ring and what is off.
  const own = styleRules(styles).filter(({ selectors }) => selectors.some((selector) => selector.includes(".fui-listbox-option") && !selector.includes(".fui-item")));
  assert.deepEqual(own.flatMap(({ declarations }) => declarations.map(([property]) => property)).filter((property) => /background|color/.test(property)), []);
});

test("items: content and title never become a containing block, or the stretched target would shrink to them", () => {
  for (const selector of [".fui-item-content", ".fui-item-title", ".fui-item-description"]) {
    const properties = Object.keys(declared(styles, selector));
    assert.ok(properties.length > 0, `missing rule ${selector}`);
    for (const property of properties) assert.doesNotMatch(property, /\b(position|transform|contain|filter|perspective|will-change|container)$/, `${selector} must stay static, without ${property}`);
  }
  // Controls of the row sit above the stretched target.
  for (const selector of [".fui-item-actions", ".fui-item-check"]) {
    assert.equal(declared(styles, selector).position, "relative", selector);
    assert.equal(declared(styles, selector)["z-index"], "1", selector);
  }
  assert.equal(declared(styles, ".fui-item-check")["inline-size"], "var(--fui-control-height-lg)");
});

test("items: a hairline stands between two rows, and a bordered list closes both of its ends", () => {
  const group = declared(styles, ".fui-item-group");
  assert.equal(group.container, "fui-item-group / inline-size");
  assert.doesNotMatch(Object.keys(group).join(" "), /border/);
  assert.doesNotMatch(Object.keys(declared(styles, ".fui-item")).join(" "), /border/);
  assert.equal(declared(styles, ".fui-item + .fui-item")["border-block-start"], "1px solid var(--fui-separator)");
  assert.deepEqual(declared(styles, ".fui-item-group[data-bordered]"), { "border-block": "1px solid var(--fui-separator)" });
  // The layout of the slots is opt-in: only when a slot is a direct child.
  assert.equal(declared(styles, ".fui-item:has(> :is(.fui-item-media, .fui-item-content, .fui-item-actions, .fui-item-header, .fui-item-footer))").display, "flex");
  assert.match(tokens, /--fui-bar: 2px/);
});

// ---------------------------------------------------------------------------- AppHeader

test("app header: banner, row, brand, navigation, then the command slot and actions at the end", () => {
  const html = renderToStaticMarkup(
    <AppHeader
      sticky
      className="extra"
      brand={<AppHeaderBrand href="/mail">Open Email</AppHeaderBrand>}
      navigation={<AppHeaderNav label="Workspace"><AppHeaderLink href="/mail" current>Mail</AppHeaderLink><AppHeaderLink href="/contacts">Contacts</AppHeaderLink></AppHeaderNav>}
      command={<button type="button" id="command">Commands</button>}
      actions={<AppHeaderAction id="account"><AppHeaderLabel>alex</AppHeaderLabel><AppHeaderCaret /></AppHeaderAction>}
    />,
  );
  assert.match(html, /^<header data-slot="app-header" data-sticky="" class="fui-app-header extra">/);
  const order = ["fui-app-header-inner", "fui-app-header-brand", "fui-app-header-nav", "fui-app-header-actions", "fui-app-header-command", "id=\"account\""].map((token) => html.indexOf(token));
  assert.deepEqual([...order].sort((a, b) => a - b), order, "document order: row, brand, nav, actions, command slot, then the actions");
  assert.match(html, /<nav data-slot="app-header-nav" aria-label="Workspace" class="fui-app-header-nav">/);
  assert.match(html, /class="fui-app-header-link" data-slot="app-header-link" aria-current="page" href="\/mail"/);
  assert.equal((html.match(/aria-current/g) ?? []).length, 1);
  assert.match(html, /<div class="fui-app-header-command"><button type="button" id="command">/);
  assert.doesNotMatch(renderToStaticMarkup(<AppHeader brand="x" />), /fui-app-header-command|data-sticky/);
  assert.match(renderToStaticMarkup(<AppHeaderPlaceholder />), /aria-hidden="true"/);
});

/** Every rule that names a part of the header or answers to its width. */
const headerRules = styleRules(styles).filter(({ selectors, at }) => [...selectors, ...at].some((text) => text.includes("app-header")));

test("app header: the command slot has a DEFINITE width in every mode, never only a flex-basis (Firefox and WebKit size the actions cluster from content)", () => {
  const base = declared(styles, ".fui-app-header-command");
  assert.equal(base.container, "command / inline-size");
  assert.equal(base.flex, "none");
  assert.equal(base.width, "var(--fui-control-height-lg)");
  // Every container-query mode that touches the slot sets `width`, and none sets a basis.
  for (const [condition, width] of [["(min-width: 72rem)", "14rem"], ["(min-width: 90rem)", "18rem"], ["(min-width: 120rem)", "22rem"]] as const)
    assert.deepEqual(declared(styles, ".fui-app-header-command", `@container app-header ${condition}`), { width }, condition);
  for (const { selectors, declarations } of headerRules) assert.ok(!declarations.some(([property]) => property === "flex-basis"), selectors.join(", "));
  // The cluster itself never shrinks, so the brand is what gives way.
  assert.equal(declared(styles, ".fui-app-header-actions").flex, "none");
});

test("app header: modes are container queries in rem on the header, its geometry is the frame's", () => {
  const header = declared(styles, ".fui-app-header");
  assert.equal(header.container, "app-header / inline-size");
  assert.equal(header.background, "var(--background)");
  for (const { selectors, declarations } of headerRules) assert.doesNotMatch(declarations.flat().join(" "), /backdrop-filter|blur/, selectors.join(", "));
  const inner = declared(styles, ".fui-app-header-inner");
  assert.equal(inner["min-height"], "var(--fui-header-height)");
  assert.equal(inner["flex-wrap"], "nowrap");
  // As it narrows: the words go, a wide logo shrinks, the name leaves its mark, and last the row wraps.
  const mode = (width: string, selector: string) => declared(styles, selector, `@container app-header (max-width: ${width})`);
  assert.equal(mode("47.99rem", ".fui-app-header-link > span")["clip-path"], "inset(50%)");
  assert.equal(mode("30rem", ".fui-app-header-logo")["max-width"], "4.5rem");
  assert.equal(mode("24rem", ".fui-app-header-brand .fui-lockup-mark:not(:empty) + .fui-lockup-text")["clip-path"], "inset(50%)");
  assert.equal(mode("19rem", ".fui-app-header-inner")["flex-wrap"], "wrap");
  // The current link's bar sits on the header hairline and is the bar token.
  assert.equal(declared(styles, '.fui-app-header-link[aria-current="page"]::after').height, "var(--fui-bar)");
  // The header is one of the surfaces that set the type of what is in them.
  assert.ok(headerRules.some(({ selectors, declarations }) => selectors[0]!.startsWith(":where(") && Object.fromEntries(declarations)["font-family"] === "var(--fui-font-sans)"));
});

// ------------------------------------------------------------------------------ Sidebar

test("sidebar menu: rows render without a provider (expanded), the count is a span inside the link, size touch and depth are hooks", () => {
  const html = renderToStaticMarkup(
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="touch" isActive depth={2} render={<a href="/inbox" />}>
          <span>Inbox</span>
          <SidebarMenuBadge>12</SidebarMenuBadge>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>,
  );
  assert.match(html, /<a href="\/inbox"[^>]* class="fui-sidebar-menu-button"/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /--fui-sidebar-depth:2/);
  assert.match(html, /<span[^>]*data-slot="sidebar-menu-badge"[^>]*>12<\/span>/);
  const touch = declared(styles, '.fui-sidebar-menu-button[data-size="touch"]');
  assert.equal(touch["min-block-size"], "var(--fui-control-height-lg)");
  assert.equal(touch["border-width"], "var(--fui-sidebar-inset) 0");
  assert.equal(touch["background-clip"], "padding-box");
  // The active bar is the 2 px Stormlight ink bar everywhere, inline-start (RTL-correct).
  const bar = declared(styles, ".fui-sidebar-menu-button[data-active]::before");
  assert.equal(bar["inset-inline-start"], "0");
  assert.equal(bar.width, "var(--fui-bar)");
  // The name ellipsizes, not the count that follows it, and the rule costs no specificity (a consumer's bare class wins).
  assert.equal(declared(styles, ':where(.fui-sidebar-menu-button > span:has(+ :is(.fui-sidebar-menu-badge, .fui-badge, .fui-status, [data-slot="badge"])))').flex, "1 1 auto");
});

// ------------------------------------------------------------------------------ Resizable

test("resizable handle: a hairline with a Stormlight line on hover, drag and focus, transparent when disabled", () => {
  const handle = declared(styles, ".fui-resizable-handle");
  assert.equal(handle["inline-size"], "1px");
  assert.equal(handle.outline, "0");
  const held = '.fui-resizable-handle:is([data-separator="hover"], [data-separator="active"], [data-separator="focus"])';
  assert.equal(declared(styles, held)["box-shadow"], "0 0 0 1px var(--ring)");
  assert.equal(declared(styles, '.fui-resizable-handle[data-separator="disabled"]').background, "transparent");
  assert.equal(declared(styles, '.fui-resizable-handle[aria-orientation="horizontal"]')["block-size"], "1px");
  assert.equal(declared(styles, held, "@media (forced-colors: active)").outline, "3px solid Highlight");
  assert.equal(typeof ResizableHandle, "function");
});

// ------------------------------------------------------------------------------ NavSwitcher

test("nav switcher: the trigger is named by its words, the title and the detail, and its marks are hidden", () => {
  const html = renderToStaticMarkup(
    <NavSwitcher layout="inline">
      <NavSwitcherTrigger label="Switch mailbox" mark="A" title="ana@example.test" description="Personal" tag={<b>2</b>} />
    </NavSwitcher>,
  );
  assert.match(html, /data-layout="inline"/);
  assert.match(html, /<span class="fui-nav-switcher-mark" aria-hidden="true">A<\/span>/);
  assert.match(html, /<span class="fui-sr-only">Switch mailbox: <\/span>/);
  assert.match(html, /<span class="fui-nav-switcher-title" dir="auto">ana@example.test<\/span>/);
  assert.match(html, /<span class="fui-nav-switcher-tag"><b>2<\/b><\/span>/);
  assert.match(html, /class="[^"]*fui-nav-switcher-chevron[^"]*"[^>]*aria-hidden="true"/);
  // Block is a size container for the mark; the popover only scrolls its list.
  assert.equal(declared(styles, '.fui-nav-switcher-trigger[data-layout="block"]').container, "nav-switcher / inline-size");
  assert.equal(declared(styles, ".fui-nav-switcher-list")["overflow-y"], "auto");
  assert.equal(declared(styles, ".fui-popover.fui-nav-switcher-popover")["--sidebar-accent"], "var(--accent)");
});

test("nav switcher: contain is on by default (markup unchanged); contain={false} marks the trigger so it makes no container", () => {
  const trigger = <NavSwitcherTrigger label="Switch mailbox" mark="A" title="ana@example.test" />;
  const base = renderToStaticMarkup(<NavSwitcher>{trigger}</NavSwitcher>);
  assert.match(base, /data-layout="block"/);
  assert.doesNotMatch(base, /data-contain/);
  assert.equal(renderToStaticMarkup(<NavSwitcher contain>{trigger}</NavSwitcher>), base);
  const open = renderToStaticMarkup(<NavSwitcher contain={false}>{trigger}</NavSwitcher>);
  assert.match(open, /data-layout="block"[^>]*data-contain="false"/);
  assert.equal(declared(styles, '.fui-nav-switcher-trigger[data-layout="block"][data-contain="false"]').container, "none");
  // The mark rules keep reading the name nav-switcher, on the trigger or on an ancestor the host names.
  assert.equal(declared(styles, ".fui-nav-switcher-mark:has(~ .fui-nav-switcher-tag)", "@container nav-switcher (max-width: 17.5rem)").display, "none");
  assert.equal(declared(styles, ".fui-nav-switcher-mark", "@container nav-switcher (max-width: 15rem)").display, "none");
});

test("description list auto: the column gap is stated outside the query, which only changes the tracks", () => {
  const item = '.fui-description-list[data-layout="auto"] .fui-description-item';
  assert.equal(declared(styles, item)["grid-template-columns"], "minmax(0, 1fr)");
  assert.equal(declared(styles, item).gap, "var(--fui-space-0-5) var(--fui-space-4)");
  const query = "@container fui-description-list (min-width: 30rem)";
  assert.equal(declared(styles, item, query)["grid-template-columns"], "minmax(8rem, 11rem) minmax(0, 1fr)");
  for (const { at, declarations } of styleRules(styles)) if (at.includes(query)) assert.doesNotMatch(declarations.flat().join(" "), /gap/);
});

// -------------------------------------------------------------------------- SettingsSection

test("settings section: the section is the size container, an inner grid answers to it, stacked opts out", () => {
  const html = renderToStaticMarkup(
    <SettingsSection title="Theme" description="Help" headingLevel={3} headingProps={{ id: "theme-title", tabIndex: -1 }} layout="stacked" id="theme">
      body
    </SettingsSection>,
  );
  assert.match(html, /<section id="theme" aria-labelledby="theme-title" aria-describedby="theme-description" data-layout="stacked" class="fui-settings-section">/);
  assert.match(html, /<div class="fui-settings-section-layout">/);
  assert.match(html, /<h3 id="theme-title" tabindex="-1" class="fui-settings-section-title">Theme<\/h3>/);
  const auto = renderToStaticMarkup(<SettingsSection title="Theme">x</SettingsSection>);
  assert.match(auto, /data-layout="auto"/);
  assert.match(auto, /aria-labelledby="[^"]+-heading"/);
  const section = declared(styles, ".fui-settings-section");
  assert.equal(section.container, "fui-settings-section / inline-size");
  assert.equal(section["inline-size"], "100%"); // a container with inline containment has no intrinsic width
  assert.notEqual(section.display, "grid");
  const layout = '.fui-settings-section:not([data-layout="stacked"]) > .fui-settings-section-layout';
  assert.equal(declared(styles, layout, "@container fui-settings-section (min-width: 36rem)")["grid-template-columns"], "minmax(0, 13rem) minmax(0, 1fr)");
  // It answers to its own width, never the viewport's.
  for (const { at, selectors } of styleRules(styles)) if (selectors.includes(".fui-settings-section")) assert.doesNotMatch(String(at), /@media [^{]*width/);
});

// ---------------------------------------------------------------------- Headings and tabs

test("headings: a level, a ref target and attributes on PageHeader and SectionHeader; the look does not change with the level", () => {
  assert.match(renderToStaticMarkup(<PageHeader title="Tools" />), /<h1 class="fui-page-title">Tools<\/h1>/);
  assert.match(renderToStaticMarkup(<PageHeader title="Tools" headingLevel={2} headingProps={{ id: "t", tabIndex: -1 }} />), /<h2 id="t" tabindex="-1" class="fui-page-title">/);
  assert.match(renderToStaticMarkup(<SectionHeader title="Runs" />), /<h2 class="fui-section-title">Runs<\/h2>/);
  assert.match(renderToStaticMarkup(<SectionHeader title="Runs" headingLevel={4} />), /<h4 class="fui-section-title">/);
  assert.equal(declared(styles, ".fui-page-title")["font-size"], "var(--fui-text-page)");
  assert.deepEqual(declared(styles, ".fui-page-title"), declared(styles, ".fui-page-heading h1"));
  assert.equal(declared(styles, ".fui-section-title")["font-size"], "var(--fui-text-md)");
  assert.deepEqual(declared(styles, ".fui-section-title"), declared(styles, ".fui-section-header h2"));
  // A heading a host focuses from code shows a ring (the global rule only covers elements it can select by class prefix at zero specificity).
  assert.equal(declared(styles, ":is(.fui-page-title, .fui-section-title, .fui-settings-section-title):focus-visible").outline, "2px solid var(--fui-focus)");
});

test("SectionHeader aside: beside the title, outside the heading; without it the markup is the 0.8.0 markup (plus the 0.10 heading class)", () => {
  // Captured from 0.8.0 before the change.
  assert.equal(
    renderToStaticMarkup(<SectionHeader title="Runs" description="d" actions={<i>a</i>} />),
    '<header class="fui-section-header"><div class="fui-section-heading"><h2 class="fui-section-title">Runs</h2><p class="fui-description">d</p></div><div class="fui-actions"><i>a</i></div></header>',
  );
  assert.equal(renderToStaticMarkup(<SectionHeader title="Runs" />), '<header class="fui-section-header"><div class="fui-section-heading"><h2 class="fui-section-title">Runs</h2></div></header>');
  const html = renderToStaticMarkup(<SectionHeader title="Mailboxes" aside={<b>3 of 10</b>} description="d" actions={<i>a</i>} headingLevel={3} headingProps={{ id: "h" }} />);
  assert.equal(
    html,
    '<header class="fui-section-header"><div class="fui-section-heading"><div class="fui-section-heading-row"><h3 id="h" class="fui-section-title">Mailboxes</h3><span class="fui-section-aside"><b>3 of 10</b></span></div><p class="fui-description">d</p></div><div class="fui-actions"><i>a</i></div></header>',
  );
  // The heading's accessible name is the title: the tag is a sibling, never inside it.
  assert.doesNotMatch(html, /<h3[^>]*>[^<]*<[^/]/);
  assert.doesNotMatch(html, /<h3[^>]*>[^<]*3 of 10/);
  // The row wraps by the header's own width and adds no containment (a size container would change every existing header).
  const row = declared(styles, ".fui-section-heading-row");
  const header = declared(styles, ".fui-section-header");
  assert.equal(row["align-items"], "center");
  for (const wrapping of [row, header]) {
    assert.equal(wrapping["flex-wrap"], "wrap");
    assert.doesNotMatch(Object.keys(wrapping).join(" "), /container/);
  }
});

test("SectionHeader aside: a count of 0 is content (a tag), while false, null and an empty string mean no aside", () => {
  const bare = '<header class="fui-section-header"><div class="fui-section-heading"><h2 class="fui-section-title">Runs</h2></div></header>';
  for (const nothing of [undefined, null, false, ""]) assert.equal(renderToStaticMarkup(<SectionHeader title="Runs" aside={nothing} />), bare);
  assert.match(renderToStaticMarkup(<SectionHeader title="Runs" aside={0} />), /<span class="fui-section-aside">0<\/span>/);
});

test("BulkActions: used as one piece the markup is the 0.8.0 markup at counts 0, 2 and 0 kept mounted", () => {
  // Captured from 0.8.0 before the parts were added.
  assert.equal(renderToStaticMarkup(<BulkActions count={0}><b>x</b></BulkActions>), "");
  assert.equal(renderToStaticMarkup(<BulkActions count={2}><b>x</b></BulkActions>), "<div class=\"fui-bulk-actions\" role=\"group\" aria-label=\"Selection actions\"><span role=\"status\">2 selected</span><div class=\"fui-actions\"><b>x</b></div></div>");
  assert.equal(renderToStaticMarkup(<BulkActions count={0} keepMounted><b>x</b></BulkActions>), "<div class=\"fui-bulk-actions\" role=\"group\" aria-label=\"Selection actions\" data-empty=\"true\"><span role=\"status\">0 selected</span><div class=\"fui-actions\" hidden=\"\"><b>x</b></div></div>");
});

test("BulkActions parts: one count for a status and an actions group that sit in different places", () => {
  const layout = (count: number, keepMounted?: boolean, hidden?: boolean) =>
    renderToStaticMarkup(
      <BulkActionsRoot count={count} keepMounted={keepMounted} className="bar">
        <label>Select all</label>
        <BulkActionsStatus />
        <form>
          <BulkActionsContent hidden={hidden}>
            <button type="button">Apply</button>
          </BulkActionsContent>
        </form>
      </BulkActionsRoot>,
    );
  // 2: a plain div (no role, no bar look) around what the consumer puts in it; the status outside the group, the group labelled.
  assert.equal(
    layout(2),
    '<div class="fui-bulk-actions-root bar"><label>Select all</label><span role="status" class="fui-bulk-actions-status">2 selected</span><form><div role="group" aria-label="Selection actions" class="fui-bulk-actions-content"><button type="button">Apply</button></div></form></div>',
  );
  // 0 without keepMounted: the parts are not rendered, what else is in the root is (select-all must stay).
  assert.equal(layout(0), '<div class="fui-bulk-actions-root bar" data-empty="true"><label>Select all</label><form></form></div>');
  // 0 kept mounted: the live region exists (visually hidden by data-empty), the actions are hidden but mounted.
  assert.equal(
    layout(0, true),
    '<div class="fui-bulk-actions-root bar" data-empty="true"><label>Select all</label><span role="status" class="fui-bulk-actions-status" data-empty="true">0 selected</span><form><div role="group" aria-label="Selection actions" class="fui-bulk-actions-content" hidden=""><button type="button">Apply</button></div></form></div>',
  );
  // A layout may keep the actions closed at any count (a phone row) without unmounting them.
  assert.match(layout(3, false, true), /class="fui-bulk-actions-content" hidden=""/);
  // Words are the consumer's: the status text, the group's name.
  const custom = renderToStaticMarkup(
    <BulkActionsRoot count={1} regionLabel="Acciones de selección">
      <BulkActionsStatus>Seleccionados: 1</BulkActionsStatus>
      <BulkActionsContent id="form">x</BulkActionsContent>
    </BulkActionsRoot>,
  );
  assert.match(custom, /<span role="status" class="fui-bulk-actions-status">Seleccionados: 1<\/span>/);
  assert.match(custom, /<div role="group" aria-label="Acciones de selección" id="form" class="fui-bulk-actions-content">x<\/div>/);
  // The parts need the root (a status without a count is a bug, not an empty render).
  assert.throws(() => renderToStaticMarkup(<BulkActionsStatus />), /must be inside BulkActionsRoot/);
  assert.throws(() => renderToStaticMarkup(<BulkActionsContent>x</BulkActionsContent>), /must be inside BulkActionsRoot/);
  // CSS: the status is visually hidden at 0 without leaving the tree; a hidden group wins over the layout's display.
  assert.equal(declared(styles, ".fui-bulk-actions-status[data-empty]")["clip-path"], "inset(50%)");
  assert.equal(declared(styles, ".fui-bulk-actions-content[hidden]").display, "none !important");
  assert.ok(!styleRules(styles).some(({ selectors }) => selectors.join().includes(".fui-bulk-actions-root"))); // no look of its own: the layout is the consumer's
});

test("tabs: the root has a class, a strip is data-scrollable, a vertical rail has its own rules and the indicator follows the active tab", () => {
  const html = renderToStaticMarkup(
    <Tabs defaultValue="a" orientation="vertical">
      <TabsList aria-label="Sections" scrollable="narrow"><TabsTrigger value="a">A</TabsTrigger></TabsList>
    </Tabs>,
  );
  assert.match(html, /class="fui-tabs"/);
  assert.match(html, /data-scrollable="narrow"/);
  assert.match(renderToStaticMarkup(<Tabs defaultValue="a"><TabsList aria-label="s" scrollable><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>), /data-scrollable="always"/);
  assert.doesNotMatch(renderToStaticMarkup(<Tabs defaultValue="a"><TabsList aria-label="s"><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>), /data-scrollable/);
  const rail = declared(styles, '.fui-tabs-list[data-orientation="vertical"]');
  assert.equal(rail["flex-direction"], "column");
  assert.equal(rail["border-inline-end"], "1px solid var(--sidebar-border)");
  assert.equal(declared(styles, '.fui-tabs-list[data-orientation="vertical"] .fui-tab[data-active]').background, "var(--fui-sidebar-active)");
  const bar = declared(styles, '.fui-tabs-list[data-orientation="vertical"] .fui-tabs-indicator');
  assert.equal(bar["inset-inline-start"], "0");
  assert.equal(bar.width, "var(--fui-bar)");
  assert.equal(bar.background, "var(--brand-ink)");
  const strip = declared(styles, '.fui-tabs-list[data-scrollable="always"]');
  assert.equal(strip["flex-wrap"], "nowrap");
  assert.equal(strip["overflow-x"], "auto");
  assert.equal(strip["scroll-snap-type"], "x proximity");
  assert.equal(declared(styles, '.fui-tabs-list[data-scrollable="always"] .fui-tab:focus-visible')["outline-offset"], "-2px");
  assert.deepEqual(declared(styles, '.fui-tabs-list[data-scrollable="narrow"]', "@media (max-width: 47.99rem)"), strip);
  // The indicator is anchored to the active tab, so a wrapped list still underlines the right row.
  const indicator = declared(styles, ".fui-tabs-indicator");
  assert.equal(indicator.top, "calc(var(--active-tab-top) + var(--active-tab-height) - 1px)");
  assert.equal(indicator.bottom, undefined);
});
