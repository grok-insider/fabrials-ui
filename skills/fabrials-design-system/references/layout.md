# Layout choices

Keep the frame and interaction consistent. Choose the content order from the task. These are examples, not mandatory stacks. See `DESIGN.md` › Layout and composition.

## The frame every page shares

- **Full-canvas width, disciplined gutters.** Every page shell, header, footer, landing, playground, documentation frame and dashboard fills **100 % of the available viewport width** with disciplined edge gutters: `clamp(1.25rem, 2.5vw, 3rem)` for public sites, landings and playgrounds, or `--fui-page-padding` (`24 px`, `16 px` below `768 px`) in compact app workspaces. Headers, sections and footers share the same gutter so their edges line up across the full canvas.
- **Borderless by default.** Use space first. Separate peers with a single `--fui-separator` divider or group a region by tone. Avoid perimeter boxes and resting shadows on structural surfaces. Controls, overlays, focus and forced colours retain their boundaries.
- **Never clamp or centre the page shell.** Never wrap a page container, header, hero, section, playground or dashboard in a narrow centred box (`max-width: 1200px / 1440px / 1520px`, `max-w-7xl`, `mx-auto`, `margin-inline: auto`, `justify-content: center` or `text-center` on a page column). Empty 500 px side wings on `2560×1440` and ultrawide screens are a defect.
- **Constrain prose measure, not the container.** Limit line length **only** on individual long-form prose blocks (`max-inline-size: 65ch` to `72ch`) or intentionally small modal/auth cards. `--fui-content` (`80rem`) is an optional cap for a single form stack (such as settings), never a centred page wrapper.
- Let wide collections and previews expand. Leave space where a wider form or an unrelated summary would make the task harder.
- **Sections** need enough space to distinguish groups. A hairline is useful when that space is tight.
- Use one descriptive `h1`. A short title can stand alone. `PageHeader` groups a title with page-level controls; `SectionHeader` is for sections with their own hierarchy.
- Omit ornament by default. Use the label voice for short technical readings. A heading does not need a label above it or a caption below it.
- **Phones.** Single column, 16 px gutter, 44 px targets, nothing scrolls sideways except a labelled table region.

Breakpoints that already exist in the code:

| Width | What changes |
| --- | --- |
| below 768 px, or a coarse pointer | Controls become 44 px; `SiteHeader` hides `navigation` and shows `mobileMenu`; dialog footers stretch their buttons |
| below 768 px | Gutter 16 px; `Sidebar` becomes a sheet; `SettingsSection` stacks |
| from 1024 px | `AuthLayout` shows its `aside` beside the form |
| docs: 1023 / 1279 / 1800 px | Sidebar to a sheet with a phone bar / page index moves inline / wider columns and larger reading type |

## Site header

`SiteHeader` spans the window. Structure: `.fui-site-header` (sticky, hairline bottom, translucent background) > `.fui-site-header-inner` (56 px tall, padded by the page gutter) > brand, navigation (fills the row), actions (pushed right).

```tsx
import { Button, ProductLockup, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SiteHeader, ThemeSwitcher } from "@fabrials/ui";
import { Menu } from "lucide-react";

<SiteHeader
  brand={<a href="/" aria-label="Spanreed home"><ProductLockup product="Spanreed" size="sm" /></a>}
  navigation={<nav aria-label="Main navigation">{links}</nav>}
  actions={<><ThemeSwitcher value={theme} onValueChange={setTheme} /><Button size="sm">Sign in</Button></>}
  mobileMenu={
    <Sheet>
      <SheetTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Open menu" />}><Menu /></SheetTrigger>
      <SheetContent side="right">
        <SheetHeader><SheetTitle>Spanreed</SheetTitle></SheetHeader>
        <nav aria-label="Mobile navigation">{links}</nav>
      </SheetContent>
    </Sheet>
  }
/>
```

- Links are plain anchors; mark the current one with `aria-current="page"` (it turns to full ink). Do not add pills, underlines or blue to the active link.
- Group a growing navigation by task. Use text first. Keep logos optional.
- Actions: theme switcher, one sign-in or primary action, optionally a repository link. No icon rows.
- Reference: `apps/site/components/site-shell.tsx`.

## Choosing the first screen

Start with the item a visitor came for. For a new page try two sketches that differ in order or interaction. Ask which one gives a useful first action at 390 px. Preserve familiar tasks when extending a product.

| Intent | Lead with | Leave out unless needed |
| --- | --- | --- |
| Find a tool | Search, categories or a short directory | A marketing introduction before the list |
| Install | Platform choice and a copyable command | A second button doing the same thing |
| Understand a component | A working specimen with direct links to its API | A screenshot of controls that look operable |
| Read a report | Finding, source, time range and the relevant evidence | A row of unrelated totals |
| Clear a queue | The next unresolved item and the action that resolves it | A full history above the work |
| Edit | Document and local tools | A dashboard above the editor |

Use a hero only when an introduction helps. Do not automatically split it into headline and artwork. Do not add a decorative canvas, numbered figures, a grid overlay or registration marks to complete a template. See `stories/highstorm.stories.tsx` (directory), `stories/instrument.stories.tsx` (install), and `apps/site/app/page.tsx` (library).

## Indexes

Scan a short list by name. Add a description only to distinguish adjacent choices. For comparable attributes use a table. For previews where appearance drives selection a flush grid is useful. Make each link name its destination. Avoid placeholder marks, repeated “Learn more” links and numbered rows without a sequence.

## Documentation

The ui.fabrials.com docs are the reference (`apps/site/components/docs/docs-shell.tsx`, `docs-toc.tsx`, `docs.css`, `apps/site/lib/docs-nav.ts`). They are site code, not package exports: adapt them, keep the structure.

- **Frame.** `SiteHeader` spans 100 % on top; below it a full-canvas three-column grid: `var(--docs-sidebar) minmax(0, 1fr) var(--docs-toc)` (`17.5rem` / `1fr` / `15.5rem`, widening to `19rem` / `1fr` / `17.5rem` from `1800 px`). The sidebar anchors to the left viewport edge, the page index anchors to the right viewport edge, and the main column fills the full remaining canvas with zero dead side wings. The frame (`DocsFrame`) stays mounted between pages so the sidebar keeps its scroll and open groups.
- **Sidebar panel.** Its `--sidebar` background and right hairline sit flush at the window's left edge. Contents, top to bottom: search button (`Search` + `Kbd` Ctrl K), the library switcher, collapsible groups, a `RepoInfo` link.
- **Library switcher.** A `DropdownMenu` with a descriptive title and a check on the current root. Add a functional icon only if it helps distinguish destinations.
- **Navigation groups.** `Collapsible` per group; pages hang off a 1 px hairline rail; the current page has `aria-current="page"`, an `--accent` background and a 2 px Stormlight bar on the rail.
- **Article.** Start with the title. Add context or page actions if needed. Prose and lists keep a `68ch`–`72ch` measure; code panels, API tables, previews and component grids use the full column. Use previous/next links for a sequence.
- **Page index.** "On this page" as a thread anchored to the right edge: an SVG line that steps in for subsections with a short diagonal; the stretch covering the sections on screen is Stormlight and ends in a dot; a "Back to top" link. Below 1280 px it becomes an inline collapsible above the content.
- **Phones.** Below 1024 px the sidebar becomes a start-side dialog opened from a sticky phone bar ("Browse docs" + search); the pager stacks below 640 px.
- **Large screens.** From 1800 px the sidebar (`19rem`) and page index (`17.5rem`) widen slightly, reading type grows to 16 px, and the centre column continues expanding across the full viewport while prose paragraphs keep their `68ch`–`72ch` measure.
- Code samples use `CodePanel`, `CodeTabs` and `PackageInstall`; file trees use `Files`; callouts use `Alert`. Syntax colours are the muted `--fui-syntax-*` inks, never Stormlight.

## App workspace

Operational screens (consoles, trackers, mail, admin) use a shell with persistent navigation. Two supported shells:

- `WorkspaceShell`: `navigation` slot, `header` slot and a `main` with a skip link. The host renders its own `aside`/`nav` and phone sheet.
- `SidebarProvider` + `Sidebar` + `SidebarInset`: the shadcn-style sidebar with groups, badges, an icon-collapsed state (`collapsible="icon"`, Ctrl/Cmd+B) and a sheet below 768 px.

Recipes for a mail-style workspace (0.8): the top bar is `AppHeader` (56 px, no blur; `brand`, `navigation`, a `command` slot and `actions`); it answers to its own width, so nothing in it uses the viewport. Below it the panes are `ResizablePanelGroup` with a 1 px `ResizableHandle` (name every handle; a `minSize` in rem keeps a pane usable). Navigation in a pane, a sheet or a popover is `SidebarMenu` rows of `size="touch"` (no provider); which mailbox or project you are in is a `NavSwitcher` above them. Records in the list pane are `ItemGroup` and `Item stretch` rows; the open one is `current` (soft Stormlight fill, 2 px bar), a picked one is `selected`. A settings dialog with a section rail is `Tabs orientation="vertical"` (`scrollable` on a phone), and the sections in its panel are `SettingsSection`s that follow the panel's width.

```tsx
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, Button, CollectionToolbar, Input, PageHeader, ProductLockup,
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger,
  Table, TableBody, TableHead, TableHeader, TableRow, ThemeSwitcher,
} from "@fabrials/ui";
import { Users } from "lucide-react";

<SidebarProvider>
  <Sidebar collapsible="icon">
    <SidebarHeader><ProductLockup product="Projects" /></SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Monitor</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive tooltip="Accounts"><Users aria-hidden /><span>Accounts</span></SidebarMenuButton>
              <SidebarMenuBadge>12</SidebarMenuBadge>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
    <SidebarRail />
  </Sidebar>
  <SidebarInset>
    <header className="flex min-h-14 items-center gap-3 border-b px-(--fui-page-padding)">
      <SidebarTrigger />
      <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>Accounts</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      <span className="flex-1" />
      <ThemeSwitcher value={theme} onValueChange={setTheme} />
    </header>
    <div className="p-(--fui-page-padding)">
      <PageHeader title="Accounts" description="Accounts you monitor and when each was last read." actions={<Button>Add account</Button>} />
      <CollectionToolbar search={<Input type="search" aria-label="Search accounts" placeholder="Search accounts…" />} filters={filters} actions={exportButton} />
      <Table aria-label="Accounts" stickyHeader>
        <TableHeader><TableRow><TableHead>Account</TableHead><TableHead numeric>Posts</TableHead></TableRow></TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  </SidebarInset>
</SidebarProvider>
```

- **Header row.** 56 px (`--fui-header-height`), hairline bottom: sidebar trigger, breadcrumb, a spacer, a search button with `Kbd`, the theme switcher. The content column fills the width; do not centre it.
- **Page header.** Use `PageHeader` for a title with context or actions. Avoid repeating a breadcrumb in an eyebrow. Put a local action with its subject.
- **Collection.** `CollectionToolbar` directly above the collection: search on the left, filters (`ToggleGroup` for views and ranges, `Select`/`MultiSelect`/`NativeSelect` for fields, `FilterChip` for active filters) and collection actions on the right. `BulkActions` appears above the table only once rows are selected.
- **Comparable records.** For shared attributes use a `Table` with `numeric` columns right-aligned in tabular figures. Let it scroll inside its own labelled region. For a queue use a list and a detail pane; for images use a gallery. Row actions can use a `DropdownMenu` from a button that names the record.
- **Summary numbers.** Only if they change the next decision. Show a trend for a time question, a named meter for a real limit, and a table for detailed comparison. Do not stack them by default.
- **Plates.** A `Card` has 4 px corners, no perimeter border and no resting shadow. Do not add one around every section. A `CardCaption` can supply missing source or period information.
- **Readings.** Sync state, time zone, units and identifiers are set in the label voice (mono 11 px, muted): "Synced 14:32 UTC", an address under a name, an id in a cell.
- **Actions on one record.** A `Toolbar variant="bar" sticky` under the title: one tab stop, `ToolbarGroup`s named for what they hold, a `ToolbarSeparator` between them. The primary action is `variant="secondary"` with `reveal="early"` so its label appears once there is room; low-priority actions are `tier="low"` and reappear as items of a `DropdownMenu` whose trigger is a `tier="overflow"` `ToolbarButton`. The toolbar measures its own width, so it works in a 358 px pane and a 62 rem column alike.
- **Detail.** A record opens on its own URL with `NavTabs` for its sections, or in a `Sheet` (`side="right"`) for a quick look. Properties use `DescriptionList`; history uses `Timeline`.
- **On a phone.** `SidebarInset frame` makes the inset a column of the window (`100dvh`) whose `SidebarInsetContent` scrolls, and adds the skip link (`skipLabel`, `contentId`). `SidebarInsetHeader` is the 56 px bar at its top — a 44 px `SidebarTrigger`, a `title` that truncates, the actions slot and `end` for one primary action — and `visibility="mobile"` (the default) draws it only where the sidebar is the sheet; `SidebarInsetHeaderActions` puts a page's key there from anywhere inside the inset. Give `SidebarProvider` `navigationKey={pathname}` so the sheet closes when the person navigates, put `SidebarClose` in the sheet's header, and `SidebarAccount` at the foot of the sidebar for the account and its menu (`theme` and `onThemeChange` add System, Light and Dark). Restyle the current row with the `--fui-sidebar-active-*` tokens, not with rules of your own.
- **Density.** `data-density="compact"` on a container tightens its controls to 32 px and its rows; it is a composition choice for dense tables, not a user preference.
- References: `stories/instrument.stories.tsx` › Workspace (the 0.10 product overview), `stories/patterns.stories.tsx` › Console (sidebar shell), `stories/foundation.stories.tsx` › Accounts (`WorkspaceShell`), `stories/monitoring.stories.tsx`.

## Chat screen

A chat is one column that fills its height: the log scrolls, the composer stays.

```tsx
import { ChatComposer, ChatMessage, Conversation, ConversationContent, ConversationFooter, ConversationScrollButton } from "@fabrials/ai-ui";

<div className="flex h-dvh flex-col">
  <Conversation stickKey={messages.length}>
    <ConversationContent measure>
      {messages.map((m) => <ChatMessage key={m.id} from={m.role}>…</ChatMessage>)}
    </ConversationContent>
    <ConversationScrollButton />
    <ConversationFooter><ChatComposer onSubmit={send} /></ConversationFooter>
  </Conversation>
</div>
```

- The parent needs a height: the conversation fills it (`h-dvh` on a page of its own, or `SidebarInset frame` inside an app).
- The column anchors to the start with the page gutter, and `measure` gives an answer the width of its text up to 52rem and the whole column for a table, a code block or a figure. `align="center"` is the host's opt-in and the one recognised exception to the house rule about centred columns (`DESIGN.md` › Layout and composition).
- `stickKey` is what brings the log back when the reader sends: the message count, applied before the next paint, so their own message never flies past. Growth is followed by an observer, never animated, and a reader who scrolls or selects is let go at once.
- Nothing is announced by default (`aria-live` is off on the log): a streaming answer read token by token is noise. Say the finished answer through `useAnnounce`, or let `ChatMessage streaming` speak for itself.
- The rail of the reader's own messages is `ConversationCheckpoints`; it hides below a 40rem container and on coarse pointers. The jump key names what arrived ("Jump to latest, 3 new messages") and a press never takes focus from the composer.
- Files dropped anywhere on the page are `DropOverlay` with `scope="page"`, or `useAttachments({ pageDrop: true })` — one of the two, never both.

## Step or exam screen

One thing asked at a time: the count and the clock above, the step, and a bar that stays at the foot.

```tsx
import { ActionBar, Button, Countdown, InlineConfirm, Progress } from "@fabrials/ui";

<div className="flex min-h-0 flex-col">
  <Progress segments={steps} label="Session" />
  <Countdown deadline={closesAt} offset={offset} onDone={close} />
  <div className="min-h-0 flex-1 overflow-y-auto px-(--fui-page-padding)">{step}</div>
  <ActionBar end={<Button onClick={check}>Check</Button>} />
</div>
```

- "End early?" is an `InlineConfirm` in the flow, above the bar: the question is not modal, the step stays readable behind it, Escape is the safe answer and focus goes back to the control that asked. `ActionBar` publishes `--fui-action-bar-size`, which the confirm scrolls clear of; a card around the bar clips with `overflow: clip`.
- The `Countdown` takes the deadline and this device's offset from the server's clock (`clockOffset(serverNow, Date.now())`), never a number it counts down. It speaks at the marks only.
- `Progress segments` names each step and says which one is current; its value is the number of settled parts. `onSegmentSelect` makes the parts buttons for a strip a person can go back through.

## Settings

A settings page is a left-anchored column of `SettingsSection` rows separated by hairlines: title, description and status on the left (13rem), controls on the right; stacked below 768 px.

```tsx
import { Badge, Button, Field, Input, PageHeader, SettingsSection, Switch } from "@fabrials/ui";

<PageHeader title="Settings" description="How this workspace looks, notifies and connects." />
<div className="grid max-w-(--fui-content) gap-6">
  <SettingsSection id="profile" title="Profile" description="How other members see you." status={<Badge tone="success">Saved</Badge>}>
    <Field label="Display name">{(props) => <Input {...props} defaultValue="Ada" />}</Field>
  </SettingsSection>
  <SettingsSection id="digest" title="Daily digest" description="A summary every morning, in the workspace time zone.">
    <label className="flex items-center gap-3"><Switch defaultChecked /> Email me a daily digest</label>
  </SettingsSection>
  <SettingsSection id="danger" title="Remove this machine" description="Local history stays on disk; the link is revoked.">
    <Button variant="destructive">Unlink machine</Button>
  </SettingsSection>
</div>
```

- `Switch` for a change that takes effect now; `Checkbox` inside a form saved together; `RadioGroup` for one choice in a form; `ThemeSwitcher` for the theme.
- Save state is shown where it happened (a `Badge` in the section's `status`, or a toast for a completed action), never only in a global banner.
- Destructive actions sit last and confirm with `AlertDialog` or `ConfirmDialog`; the confirm button names the consequence.
- The older Settings story (`stories/patterns.stories.tsx` › Settings) stacks `Card`s in a centred column; prefer `SettingsSection` (`stories/generic-patterns.stories.tsx` › Settings sections).

## Sign-in

Start with the form. `AuthLayout` can show secondary help in `aside` from 1024 px; essential instructions belong in the form. Use the actual authentication method of the host.

```tsx
import { AuthLayout, Button, Field, Input, ProductLockup } from "@fabrials/ui";

<AuthLayout
  brand={<ProductLockup product="Open Email" size="lg" />}
  title="Sign in to your mailbox"
  description="Use your mailbox password. Your administrator can reset it."
  footer="Your password is used only by this server."
  actions={<PublicPreferences />}
>
  <form className="grid gap-4">
    <Field label="Email address">{(props) => <Input {...props} type="email" autoComplete="username" />}</Field>
    <Field label="Password">{(props) => <Input {...props} type="password" autoComplete="current-password" />}</Field>
    <Button type="submit" size="lg">Sign in</Button>
  </form>
</AuthLayout>
```

- One primary action. Explain what data is shared when a provider is involved.
- `AuthLayout` is the page's `<main>` since 0.9 (the card, the footer note and the `actions` corner are inside it; the `aside` sits beside it): do not wrap it in another `<main>`. Where the host already has one around it, pass `as="div"`. `id`, `aria-label` and the other props go to that landmark (`id="main"` for a skip link).
- `AuthLayout` places its own card: beside an `aside` it anchors to the inline start of its column from 1024 px (`align="auto"`), without one it centres; `align="start"` or `"center"` override. Do not add more centring around it. The appearance and language menu goes in `actions` (a corner control that follows the card in the DOM), not in an absolutely positioned wrapper of your own.
- `MoonPhase` and `Starfield` are allowed only on sign-in and landing surfaces and stop under reduced motion.

## States

### A first load with `Loading`

```tsx
import { Loading, placeholderList, placeholderText } from "@fabrials/ui";

const placeholders = placeholderList(5, (i) => ({ id: `p${i}`, name: placeholderText(16, i), plan: placeholderText(6, i + 2) }));

<Loading when={!accounts} label="Loading accounts">
  <AccountsTable rows={accounts ?? placeholders} />
</Loading>
```

- Render the same components the finished view uses; `Loading` turns text into a bar per line, media into blocks, coloured controls into neutral shapes, keeps borders and surfaces, removes colour, and changes only paint, so nothing moves when data arrives.
- Placeholder lengths and row counts close to the real data (`placeholderText(length, seed)`, `placeholderList(count, make)`).
- `label` names what loads for assistive technology; the content is inert while loading, so keep the refresh button outside.
- `data-skeleton="keep|hide|block|fill"` tunes one part; `useLoading()` lets a component skip work it cannot show.
- As a Suspense fallback or in a Next.js `loading.tsx`: the same `<Loading when>` with placeholders; it renders on the server.
- Full guide: https://ui.fabrials.com/docs/loading-states (`apps/site/content/loading-states.mdx`).

Every collection and panel has these states. Put them where the content would be, at the content's size.

| State | Use | Notes |
| --- | --- | --- |
| First load | The real components with placeholder data inside `<Loading when label>` (0.7): it paints them as their own skeleton with no layout shift. Older versions: `Skeleton` blocks; `SidebarMenuSkeleton` in a sidebar | Not a centred spinner on an empty page, not hand-drawn grey boxes |
| Refresh | Keep the last value and show when it was read (`RelativeTime`, `LocalTime`) | A stale value says so: `StatePanel state="stale"` or a hint |
| Long wait with unknown duration | `Spinner` or `Button loading` with text that says what is happening | `Progress` only when the fraction is real; without a value only while a total is on its way (the bar then fills in place) |
| Empty | `StatePanel state="empty"` with the next action | Title says what is missing, description what to do |
| No results | `StatePanel state="empty"` with "Clear filters" | Keep the toolbar visible |
| Error | `StatePanel state="error"` (role alert) or an inline `Alert variant="destructive"` | What happened, what is unchanged, how to retry; no apology |
| Error that can be tried again | `Alert onRetry` (a promise keeps it busy and keeps focus on the key), `ErrorState onRetry` for a route | Not `onRetry` when asking again cannot help: say what still works and when it returns |
| A part that breaks | `ErrorBoundary` (`resetKey`, `fallback`, `onError`) | The page stays; the default fallback is a `StatePanel state="error"` with "Try again" |
| Offline | `StatePanel state="offline"` | Show the last snapshot |
| Completed action | `toast` from a mounted `Toaster` | Errors that need a decision stay on the page |

`StatePanel` aligns to the start by default; `align="center"` only inside a bounded empty region (an empty table body, a blank chat). A whole page that is only a state — not found, gone, a root error — is not a `StatePanel` stretched over the page: it is `StatePage` (brand, `code`, `title`, `description`, `actions`) outside the shell, a `<main>` clear of the safe areas and anchored to the gutter, with `ErrorState` for a route that failed and `BackButton` for a page opened in a new tab. A 404 in the site itself stays a left-anchored page like any other (`apps/site/app/not-found.tsx`).

## Responsive checks

- 390 px: one column, 16 px gutter, no sideways scroll, 44 px targets (segmented toggles and tabs keep their look and get a 44 px hit area there), menus in sheets.
- 768 px: gutter 24 px, sidebar visible, settings in two columns.
- 1440 px: the everyday desktop; the visual suite's widest size.
- 2560 x 1440 / 2560 x 1315: the owner's screen. Full-canvas width with disciplined edge gutters (`clamp(1.25rem, 2.5vw, 3rem)`) and ZERO empty horizontal side wings; heroes, tables, grids, playgrounds and showcases expand proportionally across the viewport; prose paragraphs keep their `65ch`–`72ch` measure; no clamped `1200–1520px` centred island.
- 200 % text size: nothing clips or overlaps.
