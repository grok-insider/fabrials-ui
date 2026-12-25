import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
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
  NavTabs,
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
  // The bar of the current row, for a host that colours it and for forced colours, is at the start of the line in both directions.
  const bar = declared(styles, ".fui-sidebar-menu-button[data-active]::before");
  assert.equal(bar["inset-inline-start"], "0");
  assert.equal(bar.width, "var(--fui-bar)");
  // A count, a state or a tag keeps its width, and the name is what gives way.
  assert.equal(declared(styles, ".fui-sidebar-menu-badge").flex, "none");
  assert.equal(declared(styles, '.fui-sidebar-menu-button > :is(.fui-badge, .fui-status, [data-slot="badge"])').flex, "none");
});

// ------------------------------------------------------------------------------ Resizable

test("resizable handle: a hairline, stronger under a pointer, Stormlight only with the keyboard's focus, transparent when disabled", () => {
  const handle = declared(styles, ".fui-resizable-handle");
  assert.equal(handle["inline-size"], "1px");
  assert.equal(handle.outline, "0");
  assert.equal(declared(styles, '.fui-resizable-handle:is([data-separator="hover"], [data-separator="active"])').background, "var(--fui-control-border-strong)");
  assert.equal(declared(styles, '.fui-resizable-handle[data-separator="focus"]')["box-shadow"], "0 0 0 1px var(--ring)");
  assert.equal(declared(styles, '.fui-resizable-handle[data-separator="disabled"]').background, "transparent");
  assert.equal(declared(styles, '.fui-resizable-handle[aria-orientation="horizontal"]')["block-size"], "1px");
  // Its line is a background, which forced colours take away.
  assert.equal(declared(styles, '.fui-resizable-handle:not([data-separator="disabled"])', "@media (forced-colors: active)").background, "CanvasText");
  assert.equal(declared(styles, '.fui-resizable-handle:is([data-separator="hover"], [data-separator="active"], [data-separator="focus"])', "@media (forced-colors: active)").outline, "3px solid Highlight");
  assert.equal(typeof ResizableHandle, "function");
});

test("description list auto: the column gap is stated outside the query, which only changes the tracks", () => {
  const item = '.fui-description-list[data-layout="auto"] .fui-description-item';
  assert.deepEqual(declared(styles, item), { "grid-template-columns": "minmax(0, 1fr)", gap: "var(--fui-space-0-5) var(--fui-space-4)" });
  assert.deepEqual(declared(styles, item, "@container fui-description-list (min-width: 30rem)"), { "grid-template-columns": "minmax(8rem, 11rem) minmax(0, 1fr)" });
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
  assert.equal(section["container-type"], "inline-size");
  assert.equal(section["inline-size"], "100%"); // a container with inline containment has no intrinsic width
  assert.notEqual(section.display, "grid");
  // The query asks for a name that only a section with two layouts has, so a stacked one keeps one column.
  assert.equal(section["container-name"], undefined);
  assert.equal(declared(styles, '.fui-settings-section[data-layout="auto"]')["container-name"], "fui-settings-section");
  assert.equal(declared(styles, ".fui-settings-section-layout", "@container fui-settings-section (min-width: 36rem)")["grid-template-columns"], "minmax(0, 13rem) minmax(0, 1fr)");
  // The line between two sections has the same space over it and under it, whatever holds them.
  assert.equal(section["padding-block"], "var(--fui-space-6)");
  assert.deepEqual(declared(styles, ".fui-settings-section:not(:first-child)"), { "border-block-start": "1px solid var(--fui-separator)" });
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
  for (const title of ["page", "section", "settings-section"]) assert.equal(declared(styles, `.fui-${title}-title:focus-visible`).outline, "2px solid var(--fui-focus)", title);
});

test("PageHeader: the way back is a slot of its own over the title, and a header without one is what it was", () => {
  assert.equal(
    renderToStaticMarkup(<PageHeader breadcrumb={<nav>Machines</nav>} title="studio-01" description="d" actions={<i>a</i>} />),
    '<header class="fui-page-header"><div class="fui-page-breadcrumb"><nav>Machines</nav></div><div class="fui-page-heading"><h1 class="fui-page-title">studio-01</h1><p class="fui-description">d</p></div><div class="fui-actions"><i>a</i></div></header>',
  );
  // eyebrow is on its way out. Until then it is over the title like the way back, so the actions are on the title's line with it too.
  assert.equal(
    renderToStaticMarkup(<PageHeader eyebrow="September" title="Usage" />),
    '<header class="fui-page-header"><div class="fui-eyebrow">September</div><div class="fui-page-heading"><h1 class="fui-page-title">Usage</h1></div></header>',
  );
});

test("page chrome is flat: the headers are the page's own tone and the sign-in card is a plate", () => {
  for (const [header, stays] of [[".fui-site-header", ".fui-site-header[data-sticky]"], [".fui-workspace-header", ".fui-workspace-header"]] as const) {
    assert.equal(declared(styles, header).background, "var(--background)", `${header} hides what passes under it`);
    assert.equal(declared(styles, header)["backdrop-filter"], undefined);
    assert.equal(declared(styles, stays)["border-bottom"], "1px solid var(--fui-separator)");
  }
  // A header that goes with the page never has anything under it.
  assert.equal(declared(styles, ".fui-site-header")["border-bottom"], undefined);
  const card = declared(styles, ".fui-auth-card");
  assert.equal(card.background, "var(--card)");
  assert.equal(card["border-radius"], "var(--fui-radius-plate)");
  for (const sign of ["border", "box-shadow"]) assert.equal(card[sign], undefined, `the card has no ${sign}: its tone is what sets it apart`);
  assert.equal(declared(styles, ".fui-auth-card", "(forced-colors: active)").border, "1px solid CanvasText");
});

test("SectionHeader aside: beside the title, outside the heading; without it there is no row around the title", () => {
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

test("BulkActions: one piece, at counts 0, 2 and 0 kept mounted", () => {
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

test("tabs: the word is on the line of its panel, the line is as wide as the word, and the target is a control's", () => {
  const tabs = (list: Partial<ComponentProps<typeof TabsList>>) =>
    renderToStaticMarkup(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections" {...list}>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
  // A strip that scrolls is a box of its own around the list, as the links of NavTabs have. It is never a stop of Tab, which
  // Firefox makes of what scrolls.
  assert.doesNotMatch(tabs({}), /fui-tabs-strip/);
  assert.match(tabs({ scrollable: true }), /<div class="fui-tabs-strip" tabindex="-1"><div [^>]*class="fui-tabs-list"/);
  assert.match(tabs({ scrollable: "narrow" }), /<div class="fui-tabs-strip" data-narrow="true" tabindex="-1">/);
  assert.match(renderToStaticMarkup(<NavTabs label="Pages" />), /<nav [^>]*class="fui-tabs-strip" tabindex="-1">/);
  // Before it runs, a page has the indicator hidden: the chosen tab draws its own mark, so there is one in every frame.
  assert.match(tabs({}), /<span [^>]*hidden=""[^>]*class="fui-tabs-indicator"[^>]*><\/span><button/);
  const line = declared(styles, ".fui-tabs-indicator");
  assert.deepEqual([line.top, line.width, line.height], ["calc(var(--active-tab-top) + var(--active-tab-height) + 3px)", "var(--active-tab-width)", "2px"]);
  const own = declared(styles, ".fui-tab[data-active]::after");
  assert.deepEqual([own["inset-block-end"], own["inset-inline"], own["block-size"], own.background], ["-5px", "0", "2px", line.background]);
  assert.equal(declared(styles, ".fui-tabs-indicator:not([hidden]) ~ .fui-tab::after").content, "none");
  assert.equal(declared(styles, ".fui-tab").padding, "0");
  // A column says the current tab with a fill: no line, no surface, no edge.
  const column = '.fui-tabs-list[data-orientation="vertical"]';
  assert.equal(declared(styles, `:where(${column}) > .fui-tab[data-active]`).background, "var(--fui-fill)");
  assert.equal(declared(styles, `${column} > .fui-tabs-indicator`).display, "none");
  assert.deepEqual([declared(styles, column).border, declared(styles, column).background], ["0", undefined]);
});

test("what is off: a row, a tab, a step and a page fade as far as the ink of a control that is off", () => {
  const faded = styleRules(styles).flatMap(({ selectors, declarations }) =>
    declarations.filter(([property]) => property === "opacity" && selectors.join().includes("disabled")).map(([, value]) => [selectors.join(", "), value]),
  );
  assert.ok(faded.length >= 6);
  for (const [selector, value] of faded) assert.equal(value, "0.45", selector);
  assert.match(declared(styles, ".fui-button:is(:disabled, [data-disabled]):not([data-loading])").color, /var\(--foreground\) 45%/);
});
