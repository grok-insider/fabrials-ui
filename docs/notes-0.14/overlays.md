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

### How overlays arrive and leave

- Everything that comes over the page fades and comes 4 px from the side it belongs to in 150 ms, and leaves in 100. A sheet no longer slides across its own width and a menu no longer grows. Reduced motion keeps the fade.
