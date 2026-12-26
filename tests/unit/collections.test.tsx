import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ContextMenu, ContextMenuTrigger, Dropzone, ListBox, SidePanel, VirtualList } from "@fabrials/ui";
import { acceptsFile, sortFiles } from "../../packages/ui/src/file-accept";
import { declared, uiStyles } from "./read-styles";
import { partAt } from "../../packages/ui/src/use-scroll-window";
import { declared, uiStyles } from "./read-styles";

const styles = uiStyles();
const rows = Array.from({ length: 5 }, (_, index) => ({ id: `r${index}`, name: `Row ${index}` }));

test("listbox: one tab stop, options with their selection, Item geometry, disabled rows marked", () => {
  const html = renderToStaticMarkup(
    <ListBox
      aria-label="Rows"
      items={rows}
      getKey={(row) => row.id}
      renderItem={(row) => row.name}
      defaultSelected={["r1"]}
      isDisabled={(row) => row.id === "r3"}
    />,
  );
  assert.match(html, /<div aria-label="Rows" role="listbox" tabindex="0"/);
  assert.equal(html.match(/role="option"/g)?.length, 5);
  assert.match(html, /aria-selected="true"[^>]*data-key="r1"[^>]*data-current=""/);
  assert.doesNotMatch(html, /data-selected/);
  assert.match(html, /aria-disabled="true"[^>]*data-key="r3"/);
  assert.match(html, /class="fui-item fui-listbox-option"/);
  assert.doesNotMatch(html, /aria-multiselectable/);
  // One choice is the open row; several are chosen ones: two states of Item, never both.
  const many = renderToStaticMarkup(<ListBox aria-label="Rows" selectionMode="multiple" defaultSelected={["r1"]} items={rows} getKey={(row) => row.id} renderItem={(row) => row.name} />);
  assert.match(many, /aria-multiselectable="true"/);
  assert.match(many, /aria-selected="true"[^>]*data-key="r1"[^>]*data-selected=""/);
  assert.doesNotMatch(many, /data-current/);
});

test("a virtual listbox draws a window of rows on a canvas as tall as all of them, each with its position", () => {
  const items = Array.from({ length: 5000 }, (_, index) => ({ id: `x${index}` }));
  const html = renderToStaticMarkup(
    <ListBox aria-label="Log" items={items} getKey={(row) => row.id} renderItem={(row) => row.id} virtual={{ estimateSize: 40, overscan: 2 }} height={400} />,
  );
  assert.match(html, /data-virtual=""/);
  assert.match(html, /class="fui-listbox-canvas" style="block-size:200000px"/);
  const drawn = html.match(/role="option"/g)?.length ?? 0;
  assert.ok(drawn > 0 && drawn < 40, `drew ${drawn}`);
  assert.match(html, /aria-posinset="1" aria-setsize="5000"/);
  const list = renderToStaticMarkup(<VirtualList aria-label="Feed" items={items} getKey={(row) => row.id} renderItem={(row) => row.id} estimateSize={40} />);
  assert.match(list, /role="region" aria-label="Feed" tabindex="0" class="fui-virtual-list"/);
  assert.match(list, /<div role="list" class="fui-listbox-canvas"/);
  assert.ok((list.match(/role="listitem"/g)?.length ?? 0) < 40);
});

test("the row that holds a point of the scroll is the last one that starts at it or before it", () => {
  const offsets = [0, 40, 100, 130];
  assert.deepEqual([-5, 0, 39.9, 40, 99, 100, 129, 130, 999].map((point) => partAt(offsets, point)), [0, 0, 0, 1, 1, 2, 2, 2, 2]);
  assert.equal(partAt([0], 50), 0);
});

test("an empty listbox shows what the host gives it", () => {
  const html = renderToStaticMarkup(<ListBox aria-label="None" items={[] as { id: string }[]} getKey={(row) => row.id} renderItem={() => null} empty={<p>Nothing here</p>} />);
  assert.match(html, /data-empty=""/);
  assert.match(html, /<div class="fui-listbox-empty"><p>Nothing here<\/p><\/div>/);
  assert.doesNotMatch(html, /role="listbox"/);
});

test("dropzone: accept rules by extension, wildcard and exact type; size and count refusals carry their reason", () => {
  const pdf = new File(["%PDF"], "Receipt.PDF", { type: "application/pdf" });
  const png = new File(["x"], "scan.png", { type: "image/png" });
  const big = new File([new Uint8Array(2048)], "photo.jpg", { type: "image/jpeg" });
  const txt = new File(["x"], "notes.txt", { type: "text/plain" });
  assert.equal(acceptsFile(pdf, ".pdf"), true);
  assert.equal(acceptsFile(png, "image/*"), true);
  assert.equal(acceptsFile(txt, ".pdf,image/*"), false);
  assert.equal(acceptsFile(txt, undefined), true);
  const sorted = sortFiles([pdf, txt, big, png], { accept: ".pdf,image/*", maxSize: 1024, maxFiles: 1 });
  assert.deepEqual(sorted.accepted.map((file) => file.name), ["Receipt.PDF"]);
  assert.deepEqual(sorted.rejected.map((item) => [item.file.name, item.reason]), [["notes.txt", "type"], ["photo.jpg", "size"], ["scan.png", "count"]]);
  assert.equal(sortFiles([pdf, png], { multiple: false }).rejected[0]?.reason, "count");
});

test("dropzone: the real file input sits in the button, named by it and described by the hint and the error", () => {
  const html = renderToStaticMarkup(<Dropzone id="up" accept=".pdf" description="PDF only." error="Too large." />);
  assert.match(html, /<input id="up" type="file" accept=".pdf" multiple="" class="fui-sr-only" aria-describedby="up-description up-error" aria-invalid="true"\/>Choose files<\/label>/);
  assert.match(html, /class="fui-dropzone" data-invalid=""/);
  assert.match(html, /role="alert">Too large\.<\/p>/);
  // Its words have a size of their own, whatever the text of the page round it.
  assert.equal(declared(uiStyles(), ".fui-dropzone-label")["font-size"], "var(--fui-text-sm)");
});

test("side panel: a server keeps the room of an open one, on a window wide enough to dock it, and nothing for a closed one", () => {
  // It is one popup in a portal, which a server cannot draw. The panel itself is tested in a browser and in the site's tests.
  assert.equal(
    renderToStaticMarkup(<SidePanel defaultWidth={320}>Body</SidePanel>),
    '<div class="fui-side-panel-slot" data-open="" style="--fui-side-panel-below:768px;--fui-side-panel-width:320px"></div>',
  );
  assert.match(renderToStaticMarkup(<SidePanel sheetBelow={false}>Body</SidePanel>), /--fui-side-panel-below:0px/);
  const room = declared(styles, ".fui-side-panel-slot[data-open]:empty");
  assert.deepEqual([room.display, room.flex, room.width], ["block", "none", "clamp(0px, (100vw - var(--fui-side-panel-below) + 1px) * 9999, var(--fui-side-panel-width))"]);
  assert.match(renderToStaticMarkup(<SidePanel open={false}>Body</SidePanel>), /^<div class="fui-side-panel-slot" style="[^"]*"><\/div>$/);
  // What it is drawn in, and the portal of a menu opened in it, are no items of the row either.
  for (const boxless of [".fui-side-panel-slot", ".fui-side-panel-slot [data-base-ui-portal]"]) assert.equal(declared(styles, boxless).display, "contents");
});

test("context menu: the trigger is a plain region; the menu renders only when opened", () => {
  const html = renderToStaticMarkup(
    <ContextMenu>
      <ContextMenuTrigger>Row</ContextMenuTrigger>
    </ContextMenu>,
  );
  assert.match(html, /data-slot="context-menu-trigger"/);
  assert.match(html, /class="fui-context-menu-trigger"/);
  assert.doesNotMatch(html, /role="menu"/);
});
