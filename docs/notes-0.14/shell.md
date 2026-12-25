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
