# Notes for 0.14: overlays

Dialogs, sheets, the side panel, the drawer, confirmations, toasts, the command palette, menus, popovers, tooltips and notices. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### Dialogs and sheets

- **One veil.** Every veil and every dialog is on one level, `--fui-z-overlay`, and only the top one has a veil. A dialog over a dialog, a dialog over a sheet and the question of `useConfirm` need nothing: delete the `z-index` a product adds to put one over the other.
- **`DialogActions` is gone.** Put the button in the `DialogFooter` and point it at the form of the body:

  ```tsx
  <DialogBody>
    <form id={formId} onSubmit={save}>…</form>
  </DialogBody>
  <DialogFooter>
    <Button type="submit" form={formId}>Save</Button>
  </DialogFooter>
  ```

  A button that needs the state of a child of the body takes it from the component that holds both.
- **The X** is a 32 px key (44 under a finger) on the first line of the title, and its mark ends where the content ends. A title gives way to it and the description under it has the whole measure. A product that placed `.fui-dialog-close` by hand drops that rule.
- **The actions of a sheet** are on its bottom edge, whether what is over them is two fields or forty.
- **The footer** wraps by the window and no longer by its own width: up to 30rem two answers share the row and the main one of three has its own. Its keys are 40 px on a fine pointer; they were 44 in a dialog under 34rem. `--fui-dialog-footer-size` and the container name `fui-dialog` are gone.
- **`closeVariant`** is `outline` by default, as the Cancel of a question is; it was `secondary`.
- **Widths and insets.** A question and a dialog over another are 26rem wide. The inset of a dialog is 24 px with a `DialogBody` too (it was 20), and 20 on a phone. The settings size has the corners of the other dialogs.
- `AlertDialogAction` does not close the dialog, as before, and says so. `closeOnClick` closes it on the click; `event.preventDefault()` in the handler keeps it open. Its shim keeps shadcn's behaviour, which is the first.
- The word of every close key is `labels.dialog.close` in `LabelsProvider`; `closeLabel` still wins.
- **Safe areas.** A padded sheet keeps the insets of a notch and of the home indicator on a phone. Content that draws its own padding reads `--fui-dialog-pad`, and in a sheet `--fui-sheet-safe-block-start`, `-block-end` and the new `-left` and `-right`.
- `DialogContent placement="start"` and `"end"` carry `data-side`, as a `Sheet` does.

### Side panel

- **One panel at every width.** Crossing `sheetBelow` no longer mounts the content again: a draft, the scroll, the selection and the focus stay, and so do `id`, `style`, `data-*` and `ref`, which the sheet used to drop.
- **Focus.** Docked, it takes none when it opens, as before. Closing it with the X or Escape gives the focus back to where it came in from; it was left on the body. `finalFocus`, a ref, says otherwise.
- It is a `<div role="complementary">`, no longer an `<aside>`, so a `ref` is an `HTMLDivElement`. The classes stay: `fui-side-panel` docked, `fui-side-panel-sheet` over the page.
- It is drawn through a portal, into its place in the row. A server draws no portal: a panel that is open from the start appears when the page hydrates, and until then its room is kept on windows of 48rem and more.
- `onWidthChange` is called when a drag lets go and at each key, no longer at every pixel of a drag, so it can write to storage as it is.
- An Escape for a menu or a question opened from a docked panel closes that alone, and so does one that a field has used (`event.preventDefault()`).
- What a docked panel opens (a menu, a select, a tooltip) is drawn in its place in the row, no longer at the end of the body, so an ancestor that clips keeps it within its edges.
- The words are `labels.sidePanel.resize` and `labels.sidePanel.close` in `LabelsProvider`; the props still win.

### Drawer, new

- **`Drawer`** is the sheet of a phone: it comes from the bottom edge, goes with the finger that pulls it, and leaves past half its height or with a flick. The X, Escape, a press on the veil and the back gesture of Android close it too. The parts are `Drawer`, `DrawerTrigger`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, `DrawerClose`, `DrawerSwipeHandle`, `DrawerPortal` and `DrawerOverlay`; there is a shim for shadcn's `drawer`.

  ```tsx
  <Drawer>
    <DrawerTrigger render={<Button variant="outline" />}>Filter messages</DrawerTrigger>
    <DrawerContent>
      <DrawerHeader>
        <DrawerTitle>Filter messages</DrawerTitle>
      </DrawerHeader>
      <Field label="Sender">{(props) => <Input {...props} />}</Field>
      <DrawerFooter>
        <DrawerClose render={<Button />}>Show messages</DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
  ```

- Every part but `Drawer` and `DrawerContent` is the dialog's, so one body serves a drawer on a phone and a `Dialog` where there is room.
- It has less than shadcn's: no `showSwipeHandle` (the handle is drawn where there is a touch screen), no `swipeDirection` (a `Sheet` stands at the sides), no `snapPoints` and no `modal={false}`.
- Base UI's `VirtualKeyboardProvider`, which moves a drawer over the keyboard of a phone, is not used: it is 37 KB of source and a phone is needed to judge it. The browser scrolls the field that takes the focus into view, as it does in a dialog.

### Confirmations

- **`ConfirmDialog` and `InlineConfirm` take the same props**: `details`, `pending`, `error`, `fallbackError`, `acknowledgement`, `acknowledgementKey` and `finalFocus`. `children` and `returnFocusRef` of `InlineConfirm` still work and are deprecated: they are `details` and `finalFocus`. `useInlineConfirm` hands out `finalFocus`.
- **Asked again, a question has nothing of the last time**: no failure, no tick, and no late answer of an action that was given up. A `ConfirmDialog` that the host closed used to open with the old error in it.
- **`useConfirm` takes `onConfirm`.** With it the dialog stays for the work and says its failure, and the promise is `true` when the action is done:

  ```tsx
  const removed = await confirm({
    title: "Remove Ada from the project?",
    confirmLabel: "Remove",
    pendingLabel: "Removing",
    destructive: true,
    onConfirm: () => removeMember(ada.id),
  });
  ```

  Without `onConfirm` nothing changes. Without a `ConfirmProvider` the browser asks, and a failure of `onConfirm` rejects, because there is no dialog to say it in.
- **"Are you sure?" is gone.** The title is the host's; a question without one says "Continue?".
- A failure is one line over the answers, in both: its words are ink and its glyph is red. In `ConfirmDialog` it was a coloured plate, and in `InlineConfirm` the words were red too.
- The words of both are the scope `confirm` of `LabelsProvider`: `cancel`, `confirm`, `question`, `failed` and `acknowledge`.
- `.fui-confirm-dialog` and `.fui-inline-confirm` stay. `.fui-inline-confirm-error` and `-acknowledgement` are `.fui-confirm-error` and `.fui-confirm-acknowledgement`; `.fui-confirm-dialog-title` is gone, as every dialog title breaks a long name now.
- An answer that destroys is solid red and the button that asks is an outline: `ConfirmActionButton buttonProps={{ variant: "outline" }}`.

### Toasts

- **`toast` and `Toaster` stand on Base UI's Toast.** The calls stay: `toast(title, options)`, `.message`, `.success`, `.info`, `.warning`, `.error`, `.loading`, `.promise` and `.dismiss`, with `id`, `description`, `duration`, `action` and `cancel`; `Toaster` keeps `position` and `closeButton`. Import `toast` from `@fabrials/ui`: one imported from `sonner` no longer reaches our `Toaster`.
- **How long.** 6 seconds, which were 4. An error, a notice with an `action` and one with `duration: Infinity` stay until they are closed, and have an X unless they have a `cancel`. The time stops under the pointer, with the focus inside, while the window is not the one in use and while the page is out of sight. A `duration` given by the caller always wins.
- **How they look.** Neutral plates, each as wide as its words up to 28rem, in a list with 8 px between them and the newest nearest the edge; three at most, and the older ones come back when there is room. The glyph has the colour. Keys are 32 px and stand on the line of the title, or under the description when there is one.
- **An error said again** without an `id` takes the place of the first, so pressing Save three times offline leaves one notice.
- **What is said before a `Toaster` is on the page waits for it.** With two mounted, the last one shows the notices, once.
- **Keys.** F6 goes to the newest notice and back to where the focus was (it was Alt+T), Tab to its buttons, and Escape closes it and nothing under it. Over a modal dialog a notice is in front, is read out and can be used.
- **For a screen reader** the list is a region named by `labels.toaster.notifications` that says things politely, and an error is said at once.
- `right` in `position` is where a line ends, so in a right-to-left page it is the left.
- Not kept, because no product passes them. On `Toaster`: `expand`, `visibleToasts`, `duration`, `gap`, `offset`, `mobileOffset`, `hotkey`, `theme`, `icons`, `invert`, `swipeDirections`, `toastOptions`, `containerAriaLabel`, `customAriaLabel` and `id` (which is now only the attribute). On `toast`: `icon`, `closeButton`, `dismissible`, `position`, `invert`, `onDismiss`, `onAutoClose`, `testId`, the class and style options, `unstyled`, `toasterId`, a function as the words, an element as `action`, `toast.custom`, `toast.getToasts`, `toast.getHistory`, and `.unwrap()` on what `toast.promise` returns, which is the id.
- **Selectors.** `.fui-toaster` stays. Sonner's attributes are gone: `[data-sonner-toast]` is `.fui-toast`, with `data-type` as before; `[data-title]`, `[data-description]`, `[data-close-button]` and `[data-button]` are `.fui-toast-title`, `.fui-toast-description`, `.fui-toast-close` and `.fui-toast-keys > .fui-button`. Everything is in the `components` layer, so one class is enough to restyle it. Radiant's rules for the edge of each kind (`globals.css:704-727`) match nothing now and can be deleted: the glyph says the kind. X Tracker reads the old attributes in `tests/r2-s6-css.test.ts:316-319`, `scripts/qa/toast.mjs` and `scripts/qa/surfaces.mjs`, and its `cancel: { label: "Cerrar" }` can go: the X says `labels.toaster.close`.

### Command palette

- **The list no longer comes from cmdk.** Exports, props, the `cmdk-*` attributes and the `data-*` states are the same, and so are the scores: a row that matched still matches, with the same number. A word is found without its accents too: "cronologia" finds Cronología. A page with a palette loads 40 KB less (12.5 compressed).
- **What it finds is in order.** The groups are sorted by their best row (they kept the order of the page), and an empty input gives the order of the page back. A row with `forceMount` keeps its place and its group shows with it.
- **Answers that arrive late.** A row that comes while something is typed is found by its text, and the keys stay on the first row until a person moves them.
- **The keys and the focus.** The first row is named by the input from the start (`aria-activedescendant`), `onValueChange` is told without a `value` too, a page does not scroll to a list further down it when it loads, a click on a row leaves the focus in the input, Shift+Home and Shift+End select text, and Enter on a button inside a row is that button's.
- **No row left.** The list is a `status` then, with what `CommandEmpty` says, and the input is `aria-expanded="false"`. It was a `listbox` without an option, which axe reports (`aria-required-children`) and which says nothing to a person who does not see it. A test that looks for the list by its role while it is empty looks for `status`.
- **A letter with Ctrl is the page's.** Ctrl with N, J, P or K moved the row and kept the key, so the Ctrl K that opened a palette went up a row instead of closing it. `vimBindings` is gone, and one key opens and closes:

  ```tsx
  useHotkeys({ "mod+k": { handler: () => setOpen((open) => !open), whenTyping: true, inOverlays: open } });
  ```

- **`CommandDialog`** needs a `<Command>` inside, as before; without it, it says so in a sentence.
- A row makes room for a tick only when it is given `data-checked`, and says it with `aria-checked`.
- `CommandItem` takes `render`: `<CommandItem render={<a href="/inbox" />}>` is a link, which opens in a tab of its own with the middle button.
- The words are the scope `command` of `LabelsProvider`: `title`, `description` and `suggestions`.
- `value` without `onValueChange` says where the keys start; with it, the host moves them. Two rows with one `value` are one row to the keys, as before.
- Not kept, because no product uses them: `asChild` (it is `render`) and the custom property `--cmdk-list-height`.
- **`CommandOptionList` and `CommandOption` are gone.** A palette you filter yourself is `<Command shouldFilter={false}>` with `CommandList` and `CommandItem`. A row that must say why it is not available stays enabled, with `aria-disabled`, and says it in `onSelect`: the arrows skip a disabled one.

### Menus, and the rows of every list that floats

- **One row** in a menu, a context menu, a select, a combobox and a palette: 32 px, 44 under a finger (a palette's was 36). The row the keys or the pointer are on is a neutral fill and nothing else: no bar, no red plate under a destructive row, no accent tint.
- **What ends a row ends on one line**: its keys, the arrow of a submenu, the tick. Only a row that can be on keeps room for the tick, so in a menu without them the keys go to the edge. The keys stand on the baseline of the words.
- A radio row is marked with a tick, as a check row is; it was a ring. A row that is on is no bolder than the others.
- `DropdownMenuItem variant="destructive"` is the one way to say it. `destructive` still works and is deprecated.
- A row that is a link (`render={<a href="…" />}`) needs no rule for its colour or its underline.
- The classes stay. The parts of `ContextMenu`, but for its trigger and its content, are the dropdown menu's under their own names.

### `StatusPopover` is gone

A status that takes a sentence is a `Popover` behind a ghost button named with it. Colour the icon yourself when the state needs attention:

```tsx
<Popover>
  <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Permissions: some actions are not available" />}>
    <CircleAlert aria-hidden style={{ color: "var(--fui-warning-ink)" }} />
  </PopoverTrigger>
  <PopoverContent>
    <PopoverHeader>
      <PopoverTitle>Permissions</PopoverTitle>
      <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
    </PopoverHeader>
    <Button variant="outline" size="sm">Ask for access</Button>
  </PopoverContent>
</Popover>
```

### The launcher of a palette

- **`CommandTrigger` is an outline button** of the height of the buttons and fields beside it: 40 px, or `size="sm"` and `"lg"`. It was a grey fill and always 44 px. `variant="outline"` can go: it is the default.
- In a row it is the one that gives way.
- For its icon alone where there is little room, name the slot: `container: command / inline-size` on the element around it, which `AppHeader` used to do. Under 12rem, and with `compact`, the launcher is a square; it was an icon in the middle of a key as wide as the slot.
- `--command-target` is gone: the height is `size`. X Tracker reads it in `tests/r2-s6-css.test.ts:280`, and its `inline-size: auto` for the launcher is the prop `fit`. AI Relay's rules for the fill and the edge of the launcher (`globals.css:348-372`) drew this look over the grey one and can go.

### The keys of a shortcut

- `"mod"` in the `shortcut` of `IconButton` and `ToolbarButton` is the main modifier, as in the `keys` of `CommandTrigger`: the tooltip prints Ctrl, or ⌘ on an Apple computer, and `aria-keyshortcuts` says both chords. The arrows and the page keys can be written as a hotkey writes them (`"arrowleft"`).

### Notices in the page

- **`tone` is the prop of `Alert`.** `variant` still works and is deprecated (the note of 0.12 said that neither was): `destructive` is `danger` and `default` is `neutral`. `data-variant` stays as it was, and so does the role: an alert for `danger`, a status for the others.
- **One neutral plate for every tone**, a step from whatever is under it: a page, a card or a dialog. The glyph says the tone, and `Alert` draws it: drop an icon that only repeated it. One that says something else, such as being offline, is still a child and takes its place. `neutral` has none. The title is ink in every tone. `--fui-alert-tone`, `-ink`, `-tint` and `-border` are gone.
- **An inline notice is 44 px high with an action and without one** (it was 56 and 46), and 52 on a touch screen (68 and 46). The action is on the line of the title.
- **Everything starts at one x.** A third child no longer falls under the icon, and a sentence with a link or some code in it is a sentence: each piece had a row to itself, as in Web's `admin/layout.tsx` and `reset-password-form.tsx`.
- The words are 14 px on lines of 20 in a page of any text size, and a description with no title over it reads in ink.
- In forced colours every glyph has the ink of the words beside it, in a notice, a toast, a question and a row, and so has an icon of yours. It kept the ink of the page's theme, which on a palette of the other kind was 1.6 to 2.9 to 1.
- The children are inside `.fui-alert-body` in both layouts, not only in the inline one: a rule written as `.fui-alert > …` goes through it. AI Relay's `login-error.tsx` lays the icon out by hand and no longer needs to.

### How overlays arrive and leave

- Everything that comes over the page fades in 150 ms and leaves in 100. A menu, a popover and a sheet come 4 px from the side they belong to, and a dialog grows from 98 %: a sheet no longer slides across its own width and a menu no longer grows. Reduced motion keeps the fade, in the same lengths.
- A tooltip, a veil and the palette take 100 ms both ways. What a key opened is there at once: a menu, a list, a popover and a tooltip.
- A drawer comes and goes as a sheet does. One that a finger lets go settles in 240 ms, or goes on down at the speed it was thrown.
- Nothing to change in a product. One that animates `.fui-menu` or `.fui-popover` from their `data-side` can write the distance in `--fui-overlay-from` on `.fui-positioner`.

### Tooltip, hover card and popover

- The keys in a tooltip are words at the end of its line, a step back, and it is as high with them as without: 28 px, where it was 32.
- `PopoverClose` says the word of every close key, `labels.dialog.close` in `LabelsProvider`. `label` still wins, and the default is still `Close`.

### New types

`DrawerProps`, `DrawerContentProps`, `ToastOptions`, `ToastAction` and `ConfirmAcknowledgement`, and the words of each new scope of `LabelsProvider`: `CommandLabels`, `ConfirmLabels`, `DialogLabels`, `SidePanelLabels` and `ToasterLabels`.

## Design

Sentences of `DESIGN.md` that change, with what to write instead.

- **Surface and finish**, the table. "Menu, popover, toast, tooltip" is "Menu, popover, toast, the command palette". A row of its own: "Tooltip | Ink, the opposite of the page, and `--fui-shadow-md`". "Dialog, sheet | The same with `--fui-shadow-lg` and a veil" is "Dialog, sheet, drawer | The same with `--fui-shadow-lg` and a veil. One veil at a time: a dialog over another brings its own and the one behind goes, so the page keeps one tone". And a new row: "Notice | The neutral fill, whatever it lies on. Its glyph has the colour of the tone, and its title is ink".
- **Motion**, the vocabulary. "It fades and comes 4 px from its trigger's side (a dialog grows from 98 %) in 150 ms, and leaves in 100" is "It fades and comes 4 px from the side it belongs to (a dialog in the middle grows from 98 %) in 150 ms, and leaves in 100. A tooltip, a veil and the command palette take 100 both ways. A drawer that a finger lets go settles in 240, or goes on down at the speed it was thrown".
- **Components**, Overlays: "Dialog, AlertDialog, Sheet, Drawer (the sheet of a phone, which goes with the finger), DropdownMenu (with submenus), ContextMenu, ImageViewer (a dark stage in both themes), Tooltip, Popover (with `PopoverClose`), HoverCard, Command (with CommandTrigger), ConfirmDialog (and `useConfirm` for a confirm you can await), Toaster (with `toast`), ZoomPan (a viewport that zooms anything)." `StatusPopover` goes, and Drawer and Toaster come in.
- **Components**, Patterns: "SidePanel (a docked detail pane, a sheet on a phone)" is "SidePanel (the detail of a row: docked, or a sheet on a phone, and one element at both)". "InlineConfirm (a question in place, for "End the session early?")" stays.
- **Components**, after the lists: "Rows are one thing in every list that floats: 32 px, a neutral fill under the pointer or the keys, a tick on what is on, and one line where everything that ends a row ends."
- **Forced colors**, at the end: "An `svg` with a colour of its own is not repainted, so its family lets it inherit there."

## Catalogue

- New: `drawer`, with a demo, three examples, a drawing and a page in Storybook. Its shim is `drawer`.
- `command` has three examples and a page in Storybook: over the page from a button and a key, results found elsewhere, and a row that says why it is not available.
- Gone: `status-popover` and its page. The recipe is the first example of `popover`.
- Written again, a row for each prop: `dialog`, `alert-dialog`, `confirm-dialog`, `sheet`, `side-panel`, `inline-confirm`, `toaster`, `command`, `command-trigger`, `dropdown-menu`, `context-menu`, `alert`, `tooltip`, `hover-card` and `popover`.
- The shims of `alert`, `command`, `dropdown-menu`, `popover`, `hover-card` and `tooltip` are generated again.

## Skill

`references/components.md`, which component to use:

- `:74`, a destructive confirmation: "`ConfirmDialog` (it runs the action and says its failure), `useConfirm()` to `await` one, or `AlertDialog` to compose your own".
- `:76`, a slim notice: unchanged.
- New: "A few settings or a short form on a phone | `Drawer`, and a `Dialog` in its place where there is room: one body serves both | A `Sheet` placed at the bottom by hand".
- New: "A status that takes a sentence, behind an icon | A `Popover` on a ghost icon `Button` named with the status | A `Tooltip`, which no touch screen shows".

`references/components.md`, the overlays:

- `:153`, `Dialog`: without `DialogActions`. "A modal task with a title and explicit actions. With a `DialogBody` the header and the footer stay and the body is what scrolls. `close="footer"` puts Close first in the footer and draws no X. The submit of a form in the body is `<Button type="submit" form={id}>` in the footer. `size` is `wide`, `settings` or `full-narrow` (the whole screen on a phone); `keepMounted` keeps what was typed. A dialog over a dialog needs nothing."
- `:154`, `AlertDialog`: add "`AlertDialogAction` does not close it: close with `open` when the work is done, or give it `closeOnClick`".
- `:155`, `ConfirmDialog`, `ConfirmActionButton`: "A question and the action behind it: the work and its failure stay in the dialog. `details`, `acknowledgement` (a box to tick first), `pending` and `error` when the host owns the request, and `finalFocus` (its function gets `"confirmed"` or `"dismissed"`) for an action that removes its trigger".
- `:156`, `useConfirm`: "`const yes = await confirm({ title, description, destructive })`; with `onConfirm` the dialog stays for the work. Mount the provider once; without it the browser asks. Not for back, forward or unload guards".
- `:157`, `Sheet`: "Filters, a quick record view, phone navigation. Its footer is on its bottom edge. `<Sheet modal={false}>` is a panel beside the page (no veil, no trap, a press outside keeps it open)…"; the rest stays.
- New, `Drawer` (`DrawerTrigger`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, `DrawerClose`): "The sheet of a phone, from the bottom edge: it goes with the finger, and the X, Escape and the veil close it too. Always modal. Every part but `Drawer` and `DrawerContent` is the dialog's, so one body fits both".
- `:158`, `DropdownMenu`: name `DropdownMenuGroup` among its parts, and "a row that destroys is `variant="destructive"`; a link is `render={<a href="…" />}`".
- `:159`, `Tooltip`: "What a control does not say, or the name of an icon (`IconButton` brings its own). The control is described by it, unless it only repeats the name. A touch screen shows none".
- `:160`, `Popover`: "A few choices or one thing to read, beside its button. `PopoverClose` is the X of a dialog: put it last, so that the focus lands on the content first. It scrolls in the room it has, so what is drawn outside its box is clipped".
- `:161`, `StatusPopover`: remove.
- `:162`, `HoverCard`: "What is behind a link, on hover and on focus. The page behind the link holds the same: the card is reached with a pointer only".
- `:163`, `Command`: "The Ctrl or ⌘ K palette over real destinations: a `Command` inside `CommandDialog`, opened by a `CommandTrigger` and by a key that closes it too, `useHotkeys({ "mod+k": { handler: toggle, whenTyping: true, inOverlays: open } })`. A row is a link with `render`. A row that has to say why it is not available has `aria-disabled` and says it in `onSelect`. `shouldFilter={false}` for a list you filter yourself".
- `:164`, `CommandTrigger`: "The launcher of a palette: an outline button of the height of its neighbours (`size`), with `keys={["mod", "K"]}`, `fit` for the width of its words and `compact` for its icon alone. It is its icon alone by itself under 12rem when the slot is `container: command / inline-size`". `CommandOptionList` and `CommandOption` go.
- `:176`, `SidePanel`: "The detail beside a list: docked and resizable from its edge, or a modal sheet below `sheetBelow`. A draft, the scroll and the focus outlive the change from one to the other. `onWidthChange` is told when a drag lets go".
- `:181`, `Alert`: "A notice that stays on the page. `tone` is `neutral`, `info`, `success`, `warning` or `danger`, said by a glyph on a neutral plate; an icon of yours takes its place. `layout="inline"` is one line of 44 px from 48rem of its own width (not for a status that refreshes)…"; the sentences on `onRetry` and `revealOnMount` stay.
- `:227`, `Toaster`, `toast`: "What just happened. Mount `Toaster` once. 6 seconds; an error and a notice with an `action` stay until they are closed. The same `id` changes a notice in place, and `toast.promise` says the work and how it ended. F6 reaches them, over a dialog too".
- `:272`, `InlineConfirm`: add "It takes the props of `ConfirmDialog`".

Elsewhere:

- `references/layout.md:216`: the button that opens the question is an outline, `<Button variant="outline">Unlink machine</Button>`.
- `references/layout.md:283`: `Alert tone="danger"`.
- `references/style-rules.md:73`: toasts are 6 px, as a menu is. `:92`: the fade is in `overlay.css`. `:93`: "100 ms for a tooltip, a veil and the palette; 150 ms for a menu, a popover, a dialog and a sheet, which leave in 100".

## Third party

- Remove `sonner` and `cmdk` from `packages/ui/package.json`. Nothing in `packages/` or `apps/site` imports them.
- A row for `THIRD_PARTY.md`. The module starts with the notice, as `/*! … */`, which the build keeps:

  ```md
  | cmdk 1.1.1 (the list of a palette) and command-score 0.1.2, by Conrad Irwin (its scores) | MIT | `packages/ui/src/command-core.ts` |
  ```

- The text that goes with it, where the licences are:

  ```text
  MIT License

  Copyright (c) 2022 Paco Coursey

  Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
  ```

  The package of command-score says MIT and has no licence file of its own.
- `docs/provenance.md`: `command.tsx` is "shadcn/ui; its core, `command-core.ts`, is adapted from cmdk 1.1.1 and command-score", `toaster.tsx` is "Fabrials, on Base UI's Toast", and the paragraph under the table names `cmdk` and `sonner` as dependencies, which they no longer are.

## Requests

- "A tree view, a bottom drawer, a time picker, a menubar, more chart kinds": the drawer is done.
- "`AlertDialogAction` is a plain button and the host closes the dialog": done. Its comment and its page say so, and `closeOnClick` closes it.
- "Move `recharts`, `embla-carousel-react`, `cmdk` and `react-resizable-panels` to optional peers or subpaths": `cmdk` is gone.
- "Remove deprecated names": `DialogActions`, `StatusPopover`, `CommandOptionList` and `CommandOption` are gone. `variant` of `Alert`, `destructive` of `DropdownMenuItem`, and `children` and `returnFocusRef` of `InlineConfirm` are deprecated and can go in the next breaking release.
- New, open: a server draws only the room of a `SidePanel` that is open from the start; its content comes when the page hydrates.

## Tokens

- **`--fui-scrim`, light: 28 % instead of 40.** `light-dark(oklch(0.12 0 0 / 28%), oklch(0 0 0 / 72%))`. Looked at over a settings page and under a sheet: at 40 % the page turns `#989898`, darker than anything the light theme draws, and at 28 it is `#b7b7b7`, still paper, while a white dialog stands out from it as well as before. Dark stays.
- `--fui-shadow-overlay` has no reader left: the palette casts the shadow of the other floating surfaces, `--fui-overlay-shadow`. It can go.
- `--fui-ease-exit` has no reader left in the packages either. It is an alias of `--fui-ease-out`.
- Not tokens, but what a component sets on itself and a product may set again there: `--fui-dialog-pad` on `.fui-dialog` (its inset), `--fui-overlay-from` on `.fui-positioner` (where a popup comes from) and `--fui-toaster-gutter` on `.fui-toaster` (how far it is from the edge).

## After the merge

- **Pictures.** These go: `commands-launcher-outline-*`, `commands-options-*` and `overlays-status-popovers-*`. These are new: `overlays-dialog-over-dialog-*`, `overlays-question-*`, `overlays-drawer-*`, `overlays-drawer-rtl-*`, `overlays-side-panel-*`, `commands-palette-rows-*`, `toast-notices-rtl-*`, `toast-kinds-*`, `menu-rows-*`, `menu-rows-rtl-*` and `drawer-list-*`. Every other picture with a dialog, a sheet, an open menu or list, a notice, a toast or a launcher changes.
- **`Sheet`** has the props it had, for the `Sidebar` of a phone. The launcher in the header of a site is a square on a phone by one line of `shell.css` (`aspect-ratio: 1`).
- **The glyph of an error.** Notices, toasts and questions say it with the octagon of `tone-glyphs.tsx`; `StatePanel` says it with a circle (`AlertCircle`). One of the two should go.
- **A bar that is dragged.** The edge of a `SidePanel` is neutral under the pointer and Stormlight only with the focus. `ResizableHandle` (`card.css`) turns Stormlight under the pointer too.
- **`"mod"` in a shortcut.** The example "With its shortcut" of `IconButton` (`examples/actions.tsx`) writes `["⌘", "K"]`, which a PC prints as well. It is `["mod", "K"]` now.
- **The settings dialog.** `SettingsDialogPage` (`stories/overlays.stories.tsx`) holds vertical `Tabs`, which have no rail and no inset of their own since *controls*. In a wide window their words stand 12 px to the left of the title, and the first tab touches the line of the header. That `TabsList` wants a padding of `calc(var(--fui-dialog-pad) - 0.75rem)`, as it has on a phone.
- **Icons in forced colours.** Three more families give an `svg` a colour of its own and no form for forced colours: `sidebar.css`, `navigation.css` and `activity.css`. With the page in the dark theme and a light palette the icon of the current row of a sidebar, and the one of a live activity, are 1.1 to 1 on the page, which nobody can see, and a sidebar folded to its icons has nothing but its bar for that row. They want `color: inherit` in a forced-colors block, as `menu.css` and `notice.css` have, and `forced colors: a glyph is in the ink of the words beside it` in `overlays.spec.ts` is the test to copy.
- **Counting icons.** An `Alert` whose host passes its own icon keeps the glyph of its tone in the page, hidden by CSS. A browser test counts what is seen (`svg:visible`), as `answers-012.spec.ts` does.
- **axe and an open menu.** `menu-rows` and `menu-rows-rtl` photograph an open menu. Base UI puts a hidden stop before and after it, which axe reports (`aria-hidden-focus`): `audit` of `tests/visual/references.ts` wants `.exclude("[data-base-ui-focus-guard]")`, as `references-012.spec.ts` has here.
