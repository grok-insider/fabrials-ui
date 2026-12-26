# Layout choices

Keep the frame and the interaction consistent; choose the order of the content from the task. These are starting points, not stacks to reproduce. The reasons are in `DESIGN.md` › Layout and composition.

## The frame every page shares

- **The whole width, one gutter.** Shells, headers, landings, playgrounds, docs and dashboards fill the viewport. The gutter is `clamp(1.25rem, 2.5vw, 3rem)` on public pages and `--fui-page-padding` (24 px, 16 below 768 px) in an application, and the header, the sections and the footer share it so that their edges line up.
- **Never a page in a centred box** (`max-width: 1200px`, `max-w-7xl`, `mx-auto`). Cap the measure of prose (`65ch` to `72ch`), of a form and of a sign-in card, never the page.
- **Space first**, then tone, then one hairline. No perimeter boxes and no resting shadows on what holds content.
- **One `h1`.** It can stand alone. `PageHeader` is for a page with actions, a way back (`breadcrumb`) or a description that adds something; `SectionHeader` for a section with its own hierarchy.
- **Phones.** One column, 16 px gutter, 44 px targets, nothing scrolls sideways except inside a labelled table.

| Width | What changes |
| --- | --- |
| below 768 px, or a coarse pointer | Controls are 44 px. `SiteHeader` shows `mobileMenu` instead of `navigation`. A dialog's buttons fill its width |
| below 768 px | Gutter 16 px. `Sidebar` is a sheet |
| from 1024 px | `AuthLayout` shows its `aside` |
| a section narrower than 36rem | `SettingsSection` stacks, wherever it stands |

## Choosing the first screen

Start with what a visitor came for. For a new page sketch two that differ in order or in interaction, and ask which gives a useful first action at 390 px. Keep the flow a product already has.

| Intent | Lead with | Leave out unless needed |
| --- | --- | --- |
| Find a tool | Search, categories or a short directory | An introduction before the list |
| Install | The platform and a command to copy | A second button that does the same |
| Understand a component | A working specimen beside its API | A picture of controls that look operable |
| Read a report | The finding, its source, its period and the evidence | A row of unrelated totals |
| Clear a queue | The next unresolved item and what resolves it | The full history above the work |
| Edit | The document and its tools | A dashboard above the editor |

References: `stories/highstorm.stories.tsx` (directory), `stories/instrument.stories.tsx` (install), `apps/site/app/page.tsx` (library). Borrow a control or an interaction, not the page.

**An index** is a list of names. A description only tells neighbours apart; for attributes to compare use a table, and a flush grid only when seeing the things side by side is how people choose. No placeholder marks, no "Learn more" on every row, no numbers without a sequence.

## Site header

```tsx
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

It spans the window, stays at the top on the tone of the page, and draws a hairline when something is under it. The line stays visible with reduced motion or without scroll timelines. Links are plain anchors; `aria-current="page"` marks the current one with a quiet fill, so add no pill, underline or blue. Actions: the theme, one main action, no row of icons.

## Application

Two shells: `SidebarProvider` with `Sidebar` and `SidebarInset` (groups, badges, folding with Ctrl or ⌘ B, a sheet on a phone), or `WorkspaceShell` with `navigation` and `header` slots when the host draws its own.

```tsx
<SidebarProvider navigationKey={pathname}>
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
    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem><SidebarAccount name={user.name} email={user.email} theme={theme} onThemeChange={setTheme} /></SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
  <SidebarInset>
    <header className="fui-workspace-header">
      <SidebarTrigger />
      <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>Accounts</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
    </header>
    <div className="grid gap-6 p-(--fui-page-padding)">
      <PageHeader title="Accounts" description="When each account was last read." actions={<Button>Add account</Button>} />
      <CollectionToolbar search={<SearchInput aria-label="Search accounts" />} filters={filters} />
      <Table aria-label="Accounts" stickyHeader>
        <TableHeader><TableRow><TableHead>Account</TableHead><TableHead numeric>Posts</TableHead></TableRow></TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  </SidebarInset>
</SidebarProvider>
```

- **Header row.** 56 px: the key of the sidebar, where you are, a search (`CommandTrigger`) at the end. The theme lives in the menu of `SidebarAccount`.
- **A collection.** `CollectionToolbar` directly above it: search, then filters, then what acts on the whole collection. Give one `size` to every control of the row. `BulkActions` appears only once rows are selected.
- **Records.** A `Table` to compare attributes, `Item` rows to scan and open, a list beside a detail pane for a queue, a gallery for pictures. The menu of a row is a `DropdownMenu` on a button that names the record.
- **Numbers above the data** only when they change the next decision. Not by default, and not as a strip of four.
- **A detail** opens at its own address with `NavTabs` for its sections, beside the list in a `SidePanel`, or in a `Sheet` for a quick look. Properties are a `DescriptionList`, history a `Timeline`.
- **What you can do to one record** is a `Toolbar variant="bar" sticky` under its title. It measures itself: `reveal="early"` shows the words of the main action once there is room, and `tier="low"` moves an action into the menu when there is not.
- **On a phone.** `SidebarInset frame` makes the inset a column of the window whose `SidebarInsetContent` scrolls. `SidebarInsetHeader` is its bar: the key of the sidebar, a title that truncates, and one action. `navigationKey` closes the sheet when the person navigates.
- **A workspace in panes** (mail, a console): `WorkspaceShell` with its bar in `header`, `ResizablePanelGroup` below it with a named handle between the panes, `Item stretch` rows in the list. Which mailbox or project you are in is a `Popover` with a `nav` of `SidebarMenuButton size="touch"` links. Settings with many sections are `Tabs orientation="vertical"`.

References: `stories/patterns.stories.tsx` › Console, `stories/instrument.stories.tsx` › Workspace, `stories/monitoring.stories.tsx`.

## Chat

One column that fills its height: the log scrolls and the composer stays.

```tsx
<div className="flex h-dvh flex-col">
  <Conversation stickKey={messages.length}>
    <ConversationContent measure>
      {messages.map((message) => <ChatMessage key={message.id} from={message.role}>…</ChatMessage>)}
    </ConversationContent>
    <ConversationScrollButton />
    <ConversationFooter><ChatComposer onSubmit={send} /></ConversationFooter>
  </Conversation>
</div>
```

- The parent needs a height (`h-dvh`, or `SidebarInset frame` in an application).
- The column starts at the gutter. `measure` keeps the text of an answer at 52rem and gives a table, code or a figure the whole column. `align="center"` is the host's choice and the one column that may be centred.
- `stickKey` is the number of messages: it brings the log back when the reader sends. Growth is followed, never animated, and a reader who scrolls or selects is let go at once.
- `turnAnchor="start"` puts each new question near the top, for answers that are read from their beginning.
- An empty conversation is a `ConversationEmpty` in the `ConversationContent`, with its suggestions as children: the composer does not move when the first message comes.
- `actions` can wait until an answer is done: the room for its keys is there from its first word.
- An answer is announced when it is finished (`useAnnounce`), never token by token.
- Files dropped anywhere: `useAttachments({ pageDrop: true })` or `DropOverlay scope="page"`, one of the two.

## One step at a time

A lesson, an exam, a set-up: the plan and the clock above, the step, and a bar that stays at the foot.

```tsx
<div className="flex min-h-0 flex-col">
  <Progress label="Session" value={done} max={steps.length} steps={steps.length} showValue={false} hint={steps[done]?.label} />
  <Countdown deadline={closesAt} offset={offset} onDone={close} />
  <div className="min-h-0 flex-1 overflow-y-auto px-(--fui-page-padding)">{step}</div>
  <ActionBar end={<Button onClick={check}>Check</Button>} />
</div>
```

"End early?" is an `InlineConfirm` above the bar, so the step can still be read. `Countdown` takes the deadline and this device's distance from the server's clock (`clockOffset(serverNow, Date.now())`), never a number it counts down.

## Settings

A column of `SettingsSection` rows from the gutter, split by hairlines: what it is at the start, its controls beside it.

```tsx
<PageHeader title="Settings" />
<div className="max-w-(--fui-content)">
  <SettingsSection id="profile" title="Profile" description="How other members see you." status={<StatusDot size="sm" tone="success" label="Saved" />}>
    <Field label="Display name"><Input defaultValue="Ada" /></Field>
  </SettingsSection>
  <SettingsSection id="digest" title="Daily digest" description="A summary every morning, in the workspace time zone.">
    <Switch label="Email me a daily digest" defaultChecked />
  </SettingsSection>
  <SettingsSection id="danger" title="Remove this machine" description="Local history stays on disk; the link is revoked.">
    <Button variant="outline">Unlink machine</Button>
  </SettingsSection>
</div>
```

- `Switch` for a change that applies now, `Checkbox` in a form that is saved, `RadioGroup` for one choice in a form, `ThemeSwitcher` for the theme.
- Say that something was saved where it happened, in `status` or in a toast.
- What destroys comes last and asks first: an outline button here, `ConfirmDialog` with the red one.

## Sign-in

Start with the form. `AuthLayout` is the page's `<main>` (pass `as="div"` where the host already has one) and places its own card: centred alone, at the start of its column beside an `aside`.

```tsx
<AuthLayout
  brand={<ProductLockup product="Open Email" size="lg" />}
  title="Sign in to your mailbox"
  description="Use your mailbox password. Your administrator can reset it."
  footer="Your password is used only by this server."
  actions={<PublicPreferences />}
>
  <form className="grid gap-4">
    <Field label="Email address"><Input type="email" autoComplete="username" /></Field>
    <Field label="Password"><PasswordInput autoComplete="current-password" /></Field>
    <Button type="submit" size="lg">Sign in</Button>
  </form>
</AuthLayout>
```

One main action, the host's real way of signing in, and a word about what is shared when a provider takes part. The `aside` holds secondary help; what a person needs is in the card.

## Documentation

The docs of ui.fabrials.com are the reference (`apps/site/components/docs/`, `apps/site/lib/docs-nav.ts`): site code to adapt, not exports.

- **Frame.** The header over three columns, `17rem minmax(0, 1fr) 15rem`, that reach both edges. The frame stays mounted between pages, so the list keeps its place.
- **List of pages.** On `--sidebar`, with no line beside it: search, then the pages in named groups that stay open. The current page is a fill and nothing else.
- **Article.** The title, one sentence, the content. Prose has a measure; code, tables and previews use the column. A component is shown on the page itself, between two hairlines: a plate would hide a component that is a plate.
- **On this page.** The headings, with the one being read in full ink. Below 1280 px it folds into a line above the content; below 1024 px the list opens from a bar.
- Give a code block a heading only when it has a name, such as a file or a terminal. Otherwise show the code and the copy key.
- Render a long index on the server. Hand each piece to the browser as the reader comes near it (`components/when-near.tsx`).
- The list gets titles and addresses, not the catalogue: a page sends what it shows. A long list of links prefetches on intent.

## States

Every collection and panel has these, where the content would be and at its size.

| State | Use | Notes |
| --- | --- | --- |
| First load | The finished view with placeholder data inside `<Loading when label>` | No spinner on an empty page and no grey boxes drawn by hand |
| Refresh | Keep the last value and say when it was read (`RelativeTime`, `LocalTime`) | A stale value says so |
| A wait with no known length | `Spinner`, or `Button loading`, with words that say what happens | `Progress` when the part done is real |
| Empty | `StatePanel state="empty"` with the next action | What is missing, then what to do |
| No results | The same, with "Clear filters" | Keep the toolbar |
| Error | `StatePanel state="error"`, or `Alert tone="danger"` in the flow | What happened, what is unchanged, how to go on. `onRetry` only when asking again can help |
| A part that breaks | `ErrorBoundary` | The page stays |
| Offline | `StatePanel state="offline"` | Show the last snapshot |
| Something was done | `toast` | What needs a decision stays on the page |
| A page that is only a state | `StatePage`, outside the shell; `ErrorState` for a route that failed | At the gutter, clear of the safe areas |

```tsx
const placeholders = placeholderList(5, (i) => ({ id: `p${i}`, name: placeholderText(16, i), plan: placeholderText(6, i + 2) }));

<Loading when={!accounts} label="Loading accounts">
  <AccountsTable rows={accounts ?? placeholders} />
</Loading>
```

`Loading` paints the real components as their own skeleton and changes only paint, so nothing moves when the data arrives. Keep the lengths and the number of rows close to the real ones, and the refresh button outside: the content is inert while it loads. `data-skeleton="keep|hide|block|fill"` tunes one part. It renders on a server, so it is also a Suspense fallback or a `loading.tsx`. The guide: https://ui.fabrials.com/docs/loading-states.

## Sizes to look at

- **390 px**: one column, 16 px gutter, 44 px targets, menus in sheets.
- **768 px**: gutter 24 px, the sidebar in view.
- **1440 px**: the everyday desktop.
- **2560 x 1315**: the owner's screen. Tables, grids, canvases and previews use the width, prose keeps its measure, and there are no empty wings.
- **200 % text**: nothing clips or overlaps.
