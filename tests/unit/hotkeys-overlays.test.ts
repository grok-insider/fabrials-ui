import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { outsideDialog } from "../../packages/ui/src/choice-keys";

// A page small enough to read: nodes with a tag, attributes and a parent, and the three questions the guard asks of them.
class Node {
  readonly children: Node[] = [];
  constructor(readonly localName: string, readonly attributes: Record<string, string> = {}, readonly parent?: Node) {
    parent?.children.push(this);
  }
  matches(list: string): boolean {
    return list.split(", ").some((part) => {
      const [, tag, name, rest] = /^([a-z]*)(?:\.([\w-]+))?(.*)$/.exec(part)!;
      if (name && !this.attributes.class?.split(" ").includes(name)) return false;
      const wanted = [...rest!.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)];
      assert.equal(wanted.map(([text]) => text).join(""), rest, `the fake node cannot match ${part}`);
      return (!tag || tag === this.localName) && wanted.every(([, name, value]) => (value === undefined ? name! in this.attributes : this.attributes[name!] === value));
    });
  }
  closest(list: string): Node | null {
    return this.matches(list) ? this : (this.parent?.closest(list) ?? null);
  }
  contains(other: unknown): boolean {
    return other === this || this.children.some((child) => child.contains(other));
  }
  querySelector(list: string): Node | null {
    for (const child of this.children) {
      const found = child.matches(list) ? child : child.querySelector(list);
      if (found) return found;
    }
    return null;
  }
}
const page = (hidden = false) => {
  const body = new Node("body");
  const root = new Node("div", hidden ? { "aria-hidden": "true", "data-base-ui-inert": "" } : {}, body);
  return { body, panel: new Node("section", {}, root), portal: new Node("div", {}, body) };
};

test("a key pressed in a dialog, a popover, a menu or the list of a select is not for the page behind it", () => {
  for (const [tag, attributes] of [
    ["div", { role: "dialog" }],
    ["div", { role: "alertdialog" }],
    ["dialog", { open: "" }],
    ["div", { role: "menu" }],
    ["div", { role: "presentation", class: "fui-menu fui-select-popup" }],
  ] as const) {
    const { panel, portal } = page();
    const overlay = new Node(tag, attributes, portal);
    const inside = new Node("button", {}, new Node("div", {}, overlay));
    const name = JSON.stringify(attributes);
    assert.equal(outsideDialog(inside, null), true, `${name}, a shortcut of the document`);
    assert.equal(outsideDialog(inside, panel), true, `${name}, a shortcut of a part of the page`);
    assert.equal(outsideDialog(inside, new Node("div", {}, overlay)), false, `${name}, a shortcut of a part of the overlay`);
  }
});

test("what is part of the page is not an overlay: a list box, a region, a menu's own button", () => {
  const { panel } = page();
  const parts: Record<string, string>[] = [{ role: "listbox", class: "fui-listbox" }, { role: "region" }, { role: "menubar" }, { "aria-haspopup": "menu", "aria-expanded": "true" }];
  for (const attributes of parts)
    assert.equal(outsideDialog(new Node("button", {}, new Node("div", attributes, panel)), null), false, JSON.stringify(attributes));
  for (const nothing of [null, undefined, {}, "body"]) assert.equal(outsideDialog(nothing, null), false);
});

test("a menu opened from a dialog is in front of the dialog's own shortcuts", () => {
  const { portal } = page();
  const scope = new Node("div", {}, new Node("div", { role: "dialog" }, portal));
  const item = new Node("div", { role: "menuitem" }, new Node("div", { role: "menu" }, new Node("div", {}, portal)));
  assert.equal(outsideDialog(item, scope), true);
});

test("with nothing focused the page still does not answer behind a modal, and what is in the modal does", () => {
  assert.equal(outsideDialog(page().body, null), false, "nothing is open");
  const { body, panel, portal } = page(true);
  const inside = new Node("div", {}, new Node("div", { role: "alertdialog" }, portal));
  assert.equal(outsideDialog(body, null), true);
  assert.equal(outsideDialog(body, panel), true);
  assert.equal(outsideDialog(body, inside), false);
});

test("useHotkeys asks it for every hotkey that does not opt in, after the guard of typing", () => {
  const hook = readFileSync(resolve(import.meta.dirname, "../../packages/ui/src/use-hotkeys.ts"), "utf8");
  assert.match(hook, /if \(!\(binding\.inOverlays \?\? options\.ignoreInOverlays === false\) && \[target, focused\]\.some\(\(node\) => outsideDialog\(node, root\)\)\) return;/);
  assert.ok(hook.indexOf("isTypingTarget(focused)") < hook.indexOf("outsideDialog(node, root)"));
  // The guard comes before the key is taken from the browser: an arrow still scrolls a dialog.
  assert.ok(hook.indexOf("outsideDialog(node, root)") < hook.indexOf("event.preventDefault()"));
});
