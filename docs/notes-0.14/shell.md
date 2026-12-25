# Notes for 0.14: navigation, disclosures, states and page chrome

## Migration

### Sidebar

- Folded away (`collapsible="offcanvas"`), the sidebar is hidden: its rows leave the Tab order and the accessibility tree when it has slid out. `SidebarRail` stays, and a `SidebarTrigger` belongs outside the sidebar.
- On a phone the sheet gets the `id`, `className`, `style`, `aria-label` and `ref` of `Sidebar`. A class that hid or sized the sidebar on wide screens now reaches the sheet too.
- `Sidebar` takes the words of the sheet in `labels` (type `SidebarLabels`), and `LabelsProvider` has the scopes `sidebar` and `sidebarAccount`. The side is the type `SidebarSide`.
- The row of `SidebarAccount` is a `SidebarMenuButton size="lg"`. The classes `fui-sidebar-account-chevron`, `-identity-name` and `-identity-email` are gone, and an active account has `aria-current`.
- The box of a floating `SidebarMenuBadge` ends 8 px from the edge of the row, where a badge inside a row ends.
- `variant="inset"` also works on the end side and folded to icons.
- The shortcut goes through `useHotkeys`: Ctrl+B alone folds the sidebar (Ctrl+Shift+B did as well), and it does nothing behind an open dialog or menu.
- `HeadingLevel` goes from 1 to 6.

### Tabs and navigation

- **Line tabs have no side padding.** The first word starts where the panel starts and the line under a word is as wide as the word. A product that gave the list a negative margin to line them up deletes it. In a box without padding, pad the list: `<TabsList style={{ padding: "0 var(--fui-space-5)" }}>`.
- `TabsList scrollable` wraps the list in `div.fui-tabs-strip`, and that is the element that scrolls. `data-scrollable` is gone. A product that set `overflow-x: auto` on `.fui-tabs-list` itself uses `scrollable`: the ring of the first tab is no longer cut and the chosen tab stays in view.
- `NavTabs` renders the same `fui-tabs-strip`. A count is plain muted text beside the word.
- **Vertical tabs** are rows with a fill: no bar, no plate, no edge. Below 48rem they stand above the panel. In a dialog without padding, pad the list.
- **`NavigationMenu` shows where you are.** `active` on a `NavigationMenuLink`, or a plain `aria-current="page"`, fills it. A trigger whose panel holds the current page takes `aria-current="true"`. The chevron no longer turns.
- A menu opened, changed or closed with a key does it at once. From one trigger to the next the panel is one plate that takes the place and the size of the next one.
- `SiteHeader` styles the plain `a` and `button` of its `navigation` (those with no `fui-` class): 32 px high, the current page (`aria-current="page"`) a fill instead of an underline.
- `Breadcrumb` draws a "/" between two steps when nobody wrote a `BreadcrumbSeparator`, and its default separator is text: `.fui-breadcrumb-slash` is gone.
- `Pagination`: the current page is a fill. On a phone "Previous" and "Next" are their arrows and keep their names.

### What opens in the page

- `Disclosure`, `Accordion` and `Collapsible` open the same way: 150 ms, in height and opacity, without a blur. A key opens and closes them at once, and so does a field that is not valid. In Firefox, which cannot grow to `auto` yet, a `Disclosure` always opens at once.
- **`DisclosureSummary` is a row**, as wide as its column, with the chevron at the end. `size="sm"` stays as wide as its words. A summary that was widened by hand drops its `w-full`.
- `DisclosurePanel` starts 4 px under the title (it was 8) and ends 16 px under its content, except after `size="sm"`. A product that wrote that space itself (`pb-3`) deletes it.
- **`CollapsibleContent` and `AccordionContent` put `className` and `style` on an element inside the panel**, so padding, margins and edges open with the rest instead of making it jump. `render` replaces the panel, not that element: a list goes inside, as in `<CollapsibleContent><ol className="…">`.
- `CollapsibleTrigger` is a bare button instead of the browser's grey one. It draws nothing, so the look and the chevron are yours, and any class you put on it wins.
- A row of `Accordion` is 44 px (it was 48). Under the pointer its chevron turns to ink, and the title is not underlined. `.fui-accordion-chevron` is `.fui-disclosure-chevron`.
- Which one: `Disclosure` for a title over its content, native and without script; `Accordion` for questions and answers between hairlines; `Collapsible` for a panel opened from somewhere else.
- In `@fabrials/ai-ui`, what opens in `ConsumptionView`, `ResetInventory`, `SynchronizedAccounts` and `LinkedAccountUsage` is a `Disclosure`: the chevron replaces the triangle of the browser. A trigger of your own inside `.fui-activity-trigger` or `.fui-sources-trigger` names its chevron `fui-activity-chevron`; `fui-disclosure-chevron` is no longer styled there.
- **The `chevron` of `DisclosureSummary` is gone.** There is one, after the words. No product passed the prop.
- **`Accordion variant="rows"` is gone**, and so are the `icon`, `aside` and `headingRef` of `AccordionTrigger` and the custom property `--fui-accordion-pad`. A stack of independent tools is one `Disclosure` per tool. Three things have no replacement: tags outside the name of the trigger (a `count` is part of it), the mark on the open row (the chevron says it) and focusing the heading from code (focus the `summary`).

  ```tsx
  <Disclosure>
    <DisclosureSummary count={<Badge>3</Badge>}>Reminders</DisclosureSummary>
    <DisclosurePanel>…</DisclosurePanel>
  </Disclosure>
  ```
- `AccordionTrigger headingLevel` goes from 1 to 6.

### Page chrome

- **`AppHeader` and its eight parts are gone** (`AppHeaderBrand`, `AppHeaderLogo`, `AppHeaderNav`, `AppHeaderLink`, `AppHeaderPlaceholder`, `AppHeaderLabel`, `AppHeaderCaret`, `AppHeaderAction`; the type `AppHeaderProps` too). An application's bar is the `header` of `WorkspaceShell`, or your own `<header>` inside `SidebarInset`; a public site's is `SiteHeader`. A box that should shrink `CommandTrigger` to its icon says so itself. Nothing replaces the navigation that shrank to icons: on a phone the pages take a row of their own and scroll in it. The whole of it:

  ```tsx
  <WorkspaceShell
    header={
      <>
        <a href="/"><ProductLockup product="Harbour" /></a>
        <div className="app-launcher"><CommandTrigger label="Search mail" keys={["mod", "K"]} /></div>
        <AccountMenu />
        <NavTabs label="Pages" className="app-pages">
          <NavTab href="/mail" current>Mail</NavTab>
          <NavTab href="/contacts">Contacts</NavTab>
        </NavTabs>
      </>
    }
  >
  ```

  ```css
  .app-launcher { container: command / inline-size; inline-size: 14rem; margin-inline-start: auto; }
  .app-pages { flex: 1 0 100%; margin-block: calc(var(--fui-space-2) * -1) calc(var(--fui-space-2) * -1 - 1px); }
  .app-pages > .fui-tabs-list { border-color: transparent; } /* the hairline is the bar's */
  @media (max-width: 47.99rem) { .app-launcher { inline-size: var(--fui-control-height-lg); } }
  ```

  It is the story Tests/Structure › Application Bar. `AccountMenu` is a `DropdownMenu` whose trigger is a `Button variant="ghost" size="icon-sm"` with an `Avatar size="sm"`.
- **`NavSwitcher` and its four parts are gone** (`NavSwitcherTrigger`, `NavSwitcherContent`, `NavSwitcherItem`, `NavSwitcherSeparator`, and their types). A switcher is a `Popover` with a `nav` of `SidebarMenuButton` links, which need no `SidebarProvider`: links stay links, so a middle click opens a tab and Tab goes through them.

  ```tsx
  const here = useRef<HTMLAnchorElement>(null);

  <Popover>
    <PopoverTrigger render={<Button variant="ghost" aria-label={`Switch mailbox: ${current.address}`} />}>
      <span dir="auto">{current.address}</span>
      <ChevronsUpDown aria-hidden />
    </PopoverTrigger>
    <PopoverContent align="start" aria-label="Switch mailbox" initialFocus={here} style={{ padding: "var(--fui-space-1)" }}>
      <nav aria-label="Accounts">
        <SidebarMenu>
          {accounts.map(({ id, address }) => (
            <SidebarMenuItem key={id}>
              <SidebarMenuButton size="touch" isActive={id === current.id} render={<Link href={`/${id}`} ref={id === current.id ? here : undefined} />}>
                <span dir="auto">{address}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </nav>
    </PopoverContent>
  </Popover>
  ```

  For a short list where the arrow keys suit better, use a `DropdownMenu` whose items render links (`<DropdownMenuItem render={<Link href="/a" />}>`): they become menu items, and Tab no longer goes through them.
