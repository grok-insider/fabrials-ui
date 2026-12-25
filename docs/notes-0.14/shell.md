# Notes for 0.14: navigation, disclosures, states and page chrome

## Migration

### Sidebar

- Folded away (`collapsible="offcanvas"`), the sidebar is hidden: its rows leave the Tab order and the accessibility tree. `SidebarRail` stays, and a `SidebarTrigger` belongs outside the sidebar.
- On a phone the sheet gets the `id`, `className`, `style`, `aria-label` and `ref` of `Sidebar`. A class that hid or sized the sidebar on wide screens now reaches the sheet too.
- `Sidebar` takes the words of the sheet in `labels` (type `SidebarLabels`), and `LabelsProvider` has the scopes `sidebar` and `sidebarAccount`. The side is the type `SidebarSide`.
- The row of `SidebarAccount` is a `SidebarMenuButton size="lg"`. The classes `fui-sidebar-account-chevron`, `-identity-name` and `-identity-email` are gone, and an active account has `aria-current`.
- The box of a floating `SidebarMenuBadge` ends 8 px from the edge of the row, where a badge inside a row ends.
- A `StatusDot` at the end of a row keeps its width and ends there too. It was cut like a second name.
- `variant="inset"` also works on the end side and folded to icons.
- The corner and the focus ring of a `size="touch"` row are those of the 40 px it paints, as in the other sizes. They were those of its 44 px target.
- In forced colours the icon of a row has the ink of its words. The current one was invisible when the theme and the system disagreed.
- The shortcut goes through `useHotkeys`: Ctrl+B alone folds the sidebar (Ctrl+Shift+B did as well), and it does nothing behind an open dialog or menu.

### Tabs and navigation

- **Line tabs have no side padding.** The first word starts where the panel starts and the line under a word is as wide as the word. A product that gave the list a negative margin to line them up deletes it. In a box without padding, pad the list: `<TabsList style={{ padding: "0 var(--fui-space-5)" }}>`.
- `TabsList scrollable` wraps the list in `div.fui-tabs-strip`, and that is the element that scrolls. `data-scrollable` is gone. A product that set `overflow-x: auto` on `.fui-tabs-list` itself uses `scrollable`: the ring of the first tab is no longer cut and the chosen tab stays in view.
- A tab chosen with a key has its line, or its plate, at once. For a pointer the plate of segmented tabs takes 150 ms, as the plate of a `ToggleGroup` does (it was 240).
- The panel of a tab is a stop of Tab, and it shows the focus ring when it has the focus. It showed nothing. The ring needs a place, so 6 of the 20 px between the tabs and the panel are now margin: a rule that sets the `padding-top` of `.fui-tab-panel` sets its `margin-top` too.
- `Tabs` in a `DialogBody scroll={false}` need no height and no `overflow` of their own: the tabs stay, and the panel has the rest and scrolls. On a phone the end of a long panel was out of reach.
- `NavTabs` renders the same `fui-tabs-strip`; the class `fui-nav-tabs` is gone. A count is plain muted text beside the word.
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
- Which one: `Disclosure` for a title over its content, native, so it opens before any script has run; `Accordion` for questions and answers between hairlines; `Collapsible` for a panel opened from somewhere else.
- In `@fabrials/ai-ui`, what opens in `ConsumptionView`, `ResetInventory`, `SynchronizedAccounts` and `LinkedAccountUsage` is a `Disclosure`: the chevron replaces the triangle of the browser. A trigger of your own inside `.fui-activity-trigger` or `.fui-sources-trigger` names its chevron `fui-activity-chevron`; `fui-disclosure-chevron` is no longer styled there.
- **The `chevron` of `DisclosureSummary` is gone.** There is one, after the words. No product passed the prop.
- **`Accordion variant="rows"` is gone**, and so are the `icon`, `aside` and `headingRef` of `AccordionTrigger` and the custom property `--fui-accordion-pad`. A stack of independent tools is one `Disclosure` per tool. Three things have no replacement: tags outside the name of the trigger (a `count` is part of it), the mark on the open row (the chevron says it) and focusing the heading from code (focus the `summary`).

  ```tsx
  <Disclosure>
    <DisclosureSummary count={<Badge>3</Badge>}>Reminders</DisclosureSummary>
    <DisclosurePanel>…</DisclosurePanel>
  </Disclosure>
  ```

### Page chrome

- **No glass.** The headers of `SiteHeader` and `WorkspaceShell` are solid, in the tone of the page. Their hairline is there while something is under them; a browser without `scroll-state` queries always draws it. `SiteHeader sticky={false}` has none. A product that made one of those lines transparent deletes the rule.
- **A bar is 56 px (`--fui-header-height`) and its line, at every width.** `SiteHeader`, the header of `WorkspaceShell` and `SidebarInsetHeader` were 61 px on a phone or with a `CommandTrigger`. What sticks under one starts at `calc(var(--fui-header-height) + 1px)`, and what stands in one is level with the product at the top of the sidebar.
- A link inside `WorkspaceShell` that is a piece of ours, such as a row of the `Sidebar`, keeps the focus ring of that piece. It had the ring of a plain link, outside it and over the rows beside it.
- A `SidebarTrigger` that comes first in the header of `WorkspaceShell`, and the bar of `SidebarInsetHeader`, put the glyph on the edge of the page, over the title.
- **`PageHeader` has a slot for the way back.** A `Breadcrumb` goes in `breadcrumb`, on a line of its own over the title. `eyebrow` is deprecated and still drawn: a fact such as a date or a count goes in `description`, and the name of a section that the navigation already shows goes away. `rg 'eyebrow=' -g '*.tsx'` finds them.
- What is at the end of a `PageHeader` or a `SectionHeader` is centred on the title's line, a button or a word, and adds no height: a header of one line is 36 px, and 24 for a section, with it or without it. The description of a page starts 8 px under the title (it was 4).
- The card of `AuthLayout` is a plate: no edge, no shadow, and 24 px on every side.
- `HeadingLevel` goes from 1 to 6, and every `headingLevel` of these pieces takes it.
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
  .app-pages { flex: 1 0 100%; margin-block: calc(var(--fui-space-2) * -1) calc(var(--fui-space-1-5) * -1 - 1px); }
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

### Settings

- **A `SettingsSection` brings its own space**, 24 px over the line and 24 under it (it had none over it). Take the gap off what holds several of them, such as `flex flex-col gap-10`, or the space is there twice. A list that gives each section its own padding and draws the lines itself keeps working.
- Beside the name, a control is centred on its line, a text shares its baseline, and what is taller starts where it starts. A margin that lined up a control by hand goes. The first control of a list can reach 8 px over the top of its section.
- On a phone every control goes under the words, on their edge.

### States

- **`StatePanel` is a neutral plate in every state.** The glyph has the colour; the red plate of an error is gone, so a rule that repainted `[data-state="error"]` can go too. The actions are on the title's line where there is room, and under the words, on their edge, where there is not.
- **`StatePage` draws its title, text and actions with the body of `StatePanel`.** Its props do not change: `code` ("404") follows the title in muted ink, and `children` come before the actions. The classes `fui-state-page-title`, `-description`, `-actions` and `-body` are gone; inside `.fui-state-page` they are `.fui-state-title`, `.fui-description`, `.fui-actions` and `.fui-state-body`.
- `ErrorState` sets only the reference itself in the mono face, and takes its words from `LabelsProvider` (scope `errorState`). `BackButton` does the same (`backButton`).

### Scrolling, and dropping files

- The thumb of `ScrollArea` has two inks, both tokens: `--fui-control-border` at rest, and `--fui-control-border-strong` while it scrolls or is under the pointer. Its corners are 2 px. `--fui-scrollbar-ink` is a colour now, where it was a percentage.
- **`DropOverlay` answers only a drag that carries files.** A selection of text or a link dragged across it neither shows the panel nor hides it. The panel that refuses a kind of file is a neutral plate with a red sign.

### Words

`LabelsProvider` reaches what only took its words as props, or took none. A prop still wins.

| Scope | Words | Type |
| --- | --- | --- |
| `backButton` | `back` ("Go back") | `BackButtonLabels` |
| `breadcrumb` | `label`, `more` | `BreadcrumbLabels` |
| `bulkActions` | `region`, `selected(count, locale)` | `BulkActionsLabels` |
| `collectionToolbar` | `label` | `CollectionToolbarLabels` |
| `dropOverlay` | `drop`, `refused` | `DropOverlayLabels` |
| `errorState` | `title`, `description`, `retry`, `home`, `reference(id)`, `copyReference`, `copied` | `ErrorStateLabels` |
| `pagination` | `label`, `previous`, `next`, `more` | `PaginationLabels` |
| `sidebar`, `sidebarAccount` | the sheet of a phone, the menu of the account | `SidebarLabels`, `SidebarAccountLabels` |
| `workspaceShell` | `skip` ("Skip to content") | `WorkspaceShellLabels` |

## Design

- Motion, The set: "240 ms for what changes place or size (`--fui-duration-slow`)" becomes "240 ms for what changes place or size (`--fui-duration-slow`), except a panel that opens in the page and the plate of a choice, which take 150".
- Motion, The vocabulary: the row "A choice in a group" says "The plate slides to what a pointer chooses, in 150 ms", for `ToggleGroup`, `Tabs` and `ThemeSwitcher`. The notes of *controls* give `Tabs` a row of its own with 240 ms: it does not need one.
- Motion, The vocabulary: the row "A panel opens in the page" says "Its height grows and its content fades in, in 150 ms".
- Components, Collections: "Tabs (vertical rail, scrolling strip)" becomes "Tabs (a column beside the panel, a strip that scrolls)", and "Accordion (rows for a stack of tools), Disclosure" becomes "Accordion (questions and answers), Disclosure (a title over its content, one for each tool of a stack), Collapsible (a panel for a button of your own)".
- Components, Patterns: `AppHeader` and `NavSwitcher` go.

## Catalogue

- `/docs/components/app-header` and `/docs/components/nav-switcher` are gone, with their examples and specimens.
- In the entries of these components every prop has its own row and its own sentence.
- `components/examples/shell-012.tsx`, "The current row, painted by tokens": it still sets `--fui-sidebar-active-bar: transparent`, in its code and in its style. That is the default now, so both can go once the branches are together (the base changes the lines beside them).

## Skill

`references/components.md`, the first table (rows to replace, by their first words):

| Task | Use | Not |
| --- | --- | --- |
| The top bar of an app (brand, pages, search, account) | The `header` of `WorkspaceShell` with `ProductLockup`, `CommandTrigger`, an account menu and `NavTabs`; beside a `Sidebar`, a `SidebarTrigger` first | `SiteHeader`, which is for a public site |
| Which mailbox, workspace or project you are in | A `Popover` with a `nav` of `SidebarMenuButton size="touch"` links; for a short list, a `DropdownMenu` whose items render links | A `Select` |
| Show or hide detail in place | `Disclosure` (native `details`): a row with its chevron at the end | A hand-styled `details` |
| A stack of independent tools | One `Disclosure` for each, with its `count` | An `Accordion` |
| A panel that a button of your own opens | `Collapsible` | A state and a conditional |

`references/components.md`, the rows of each piece:

- `Tabs`: "Peer panels on one page; not steps. A line tab has no side padding: its word starts where the panel does. `orientation="vertical"` is a column of rows beside the panel (above it below 48rem), the chosen one a fill. `TabsList scrollable` (`true`, or `"narrow"` below 48rem) is one line that scrolls and keeps the chosen tab in view."
- `Disclosure`: "A native `details`: a 44 px row as wide as its column, the count in its name, the panel always mounted. It opens by itself for a field that is not valid. `size="sm"` is a quiet line as wide as its words."
- `Accordion`, `Collapsible`: "`Accordion` is for questions and answers between hairlines. `Collapsible` is a panel for a button of your own: the trigger draws nothing, and `className` goes on what is inside the panel."
- `ScrollArea`: "a slim thumb" instead of "a slim round thumb", and at the end "Buttons or links at its edges need 4 px of room, or it cuts their ring".
- `AppHeader` and `NavSwitcher`: the rows go.
- `NavigationMenu`: "Grouped top-level links on public sites. `active` on a link, or `aria-current="page"`, marks it and the trigger that holds it."
- `Sidebar` family: add "Folded away, its rows leave the Tab order; `SidebarRail`, or a `SidebarTrigger` outside it, brings it back. On a phone the props of `Sidebar` are the sheet's."
- `Breadcrumb`: "Where the page sits: the `breadcrumb` of `PageHeader`, or the start of a bar. It draws its own separators."
- `WorkspaceShell`: "`navigation` and `header` slots and a skip link (`skipLabel`, `contentId`)."
- `PageHeader`: "`title`, `description`, `actions`, `breadcrumb` (the way back, over the title); `headingLevel`, `headingRef`, `headingProps`. `eyebrow` is deprecated." The example under the table passes `breadcrumb={<Breadcrumb>…</Breadcrumb>}`.
- `StatePanel`: "`variant="inline"` (no surface, for overlays)" and "`actions` (on the title's line, or under the words where it is narrow)".
- `StatePage`: "`code` ("404", after the title in muted ink)".
- `SettingsSection`: add "It brings the line and the space around it, so nothing around it adds a gap."
- `DropOverlay`: "the panel over the area that takes a drop of files, and of nothing else".

`references/layout.md`:

- Site header: "(sticky, on the tone of the page, with a hairline while something is under it)", and "mark the current one with `aria-current="page"`: it is a quiet fill. Do not add an underline or blue."
- Workspace, the recipe for mail: "The top bar is the `header` of `WorkspaceShell` (56 px): `ProductLockup`, the `CommandTrigger` in a box that is `container: command / inline-size`, the account menu, and `NavTabs` in a row of their own." And: "which mailbox or project you are in is a `Popover` with a `nav` of the same rows. A settings dialog with many sections is `Tabs orientation="vertical"` in a `DialogBody scroll={false} padding="none"`."
- Workspace, the example: its `<header className="flex min-h-14 …">` is `<header className="fui-workspace-header">`, and the theme goes in the menu of `SidebarAccount`.
- Page header: "Avoid repeating a breadcrumb in an eyebrow" becomes "The way back goes in `breadcrumb`".
- Settings: "stacked below 768 px" becomes "stacked where the section itself is narrower than 36rem". The example loses `gap-6`: a section brings its own space.

`references/style-rules.md`:

- "It marks focus, links, checked controls and the current navigation item (…)" becomes "It marks focus, links, checked controls and the line under the chosen tab. The current item of a navigation is a neutral fill."
- "scrollbar thumbs" leaves the list of what is round.
- No eyebrow: its last sentence becomes "`PageHeader` has no label over its title: `breadcrumb` is the way back, and a fact goes in `description`."

## Third party

Nothing to add or remove.

## Requests

- `docs/requests.md`, "A `DropOverlay` over an area with no content has no height": answered in its page. The area is as high as its content, so an empty one needs a height of its own.
- `docs/requests.md`, the list of what is better than what Radiant carries: `PageHeader eyebrow` is `PageHeader breadcrumb`.
- New: `NavTabs` does not bring a current link that is out of view into it on a phone. x-tracker built `TabScroll` for that. `TabsList scrollable` does it, with the hook `useRevealSelectedTab` of `tabs.tsx`; `NavTabs` could share it, reading `aria-current`. CSS alone is not enough: `scroll-initial-target` works in Chromium only (measured in 161, not in Firefox 162 or WebKit 27.2), and there it does not follow a change of page.
- New: folded to icons, a sidebar shows no mark when the current page is a row of a sub menu, because those rows are not there. A host can pass `isActive` to the parent row while it is folded.
- To decide: `BulkActions` exists twice, as one piece and as three parts, and no product uses either.

## Tokens

Two lines, together:

- `--fui-sidebar-active: var(--fui-fill-hover)`. Today it is `--fui-fill`, which is the grey of a row under the pointer (31 against 32 of 255 in dark, 230 against 232 in light), so only the ink of the icon tells the current row from the hovered one.
- `--sidebar-accent: var(--fui-fill)`. Today it is `--accent`, an opaque tone made for the ground of a sidebar. In the popover of a switcher it is wrong: in light, the row under the pointer (232) is darker than the current one (241).

Seen with the final sheet in both themes, on a sidebar and in the popover of the switcher:

| | Tone of 255: ground, under the pointer, current | Contrast of the current row's name | And of a count in it |
| --- | --- | --- | --- |
| Sidebar, dark | 10, 31, 42 | 12.60 | 4.98 |
| Sidebar, light | 244, 230, 220 | 14.52 | 5.19 |
| Popover, dark | 24, 43, 54 | 10.60 | 4.19 |
| Popover, light | 255, 241, 230 | 15.95 | 5.70 |

The one below 4.5 is a muted count in the current row of a popover, in dark: no recipe has one. A product that adds it gives the count the ink of the row. A product that sets either token keeps its own tone.
