import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import * as aiUi from "../../packages/ai-ui/src/index";
import * as ui from "../../packages/ui/src/index";

// Two documents describe what the packages export, and both drift the moment a piece lands without them: the agent skill's
// table (`skills/fabrials-design-system/references/components.md`) and the site's catalogue (`apps/site/lib/ui-catalog.ts`).
// A third, the migration note, is what a product reads before it upgrades, so an export it never names is one nobody finds.
// This test holds the three to what the two indexes export. While a release is being made its parts write what these
// documents will say in `docs/notes-0.14/<area>.md`; the folder goes when the notes are folded in.

const root = resolve(import.meta.dirname, "../..");
/** Every name the two indexes export as a value; types leave nothing behind. */
const exportsNow = new Set([...Object.keys(ui), ...Object.keys(aiUi)]);
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const drafts = resolve(root, "docs/notes-0.14");
const drafted = existsSync(drafts) ? readdirSync(drafts).map((file) => readFileSync(resolve(drafts, file), "utf8")).join("\n") : "";
/** A document, with the notes that will be folded into it. */
const notes = (path: string) => (existsSync(resolve(root, path)) ? read(path) : "") + drafted;
const mentions = (text: string, name: string) => new RegExp(`(?<![\\w$])${name.replace(/[$]/g, "\\$")}(?![\\w$])`).test(text);

/** A name counted as `PascalCase`: a component, a class or a provider a product names in its own markup. */
const isComponent = (name: string) => /^[A-Z][a-z]/.test(name);
const components = [...exportsNow].filter(isComponent).sort();

// Parts that are documented through the component they belong to, with the reason each one is not a row of its own.
const THROUGH_PARENT: Record<string, string> = {
  AlertDialogFooter: "a part of AlertDialog",
  AlertDialogHeader: "a part of AlertDialog",
  AlertDialogMedia: "a part of AlertDialog",
  AlertDialogOverlay: "a part of AlertDialog",
  AlertDialogPortal: "a part of AlertDialog",
  DialogOverlay: "a part of Dialog",
  DialogPortal: "a part of Dialog",
  DropdownMenuGroup: "a part of DropdownMenu",
  DropdownMenuPortal: "a part of DropdownMenu",
  SelectScrollDownButton: "a part of Select, drawn by its own list",
  SelectScrollUpButton: "a part of Select, drawn by its own list",
  ImageViewerControlContext: "an internal context of ImageViewerProvider, reached through useImageViewer",
  ImageViewerGroupContext: "an internal context of ImageViewerGroup",
  ImageViewerOpenContext: "an internal context of ImageViewerProvider, reached through ZoomableImage",
  SidebarInsetContent: "a part of SidebarInset, named in its row",
  SidebarInsetHeaderActions: "a part of SidebarInsetHeader, named in the Sidebar row",
  FieldRequiredMark: "drawn by Field `required`; named in the Field row",
  FieldOptionalMark: "drawn by Field `optional`; named in the Field row",
  ModifierKeyText: "the text of a key chord; useModifierKey and Kbd cover the job, named in the Kbd row",
};

// A rule instead of one line per name: a part whose name ends like this is documented by the component it starts with.
const SUFFIXES = [
  { pattern: /^[A-Z][\w]*Portal$/, reason: "a portal of the overlay it starts with" },
  { pattern: /^[A-Z][\w]*Overlay$/, reason: "the scrim of the overlay it starts with" },
];

const throughParent = (name: string) => name in THROUGH_PARENT || SUFFIXES.some((suffix) => suffix.pattern.test(name));

test("every public component is in the skill's table or in the site catalogue", () => {
  const table = notes("skills/fabrials-design-system/references/components.md");
  const catalogue = read("apps/site/lib/ui-catalog.ts");
  const missing = components.filter((name) => !mentions(table, name) && !mentions(catalogue, name) && !throughParent(name));
  assert.deepEqual(
    missing,
    [],
    `document these in references/components.md (or the catalogue): ${missing.join(", ")}`,
  );
});

test("every part excused as documented through its parent still exists", () => {
  for (const [name, reason] of Object.entries(THROUGH_PARENT)) {
    assert.ok(reason.length > 8, `${name} needs a reason`);
    assert.ok(exportsNow.has(name), `${name} is on the list as ${reason}, but the package no longer exports it`);
  }
  for (const { pattern, reason } of SUFFIXES) {
    const matched = [...exportsNow].filter((name) => pattern.test(name));
    assert.ok(matched.length > 0, `the rule "${reason}" (${pattern}) matches nothing`);
    for (const name of matched) assert.ok(isComponent(name), `${name} matched ${pattern} but is not a component`);
  }
});

const baseline = JSON.parse(read("tests/unit/__baselines__/exports-0.13.json")) as { version: string; valueExports: string[] };

test("the migration note names every export that arrived or left since 0.13", () => {
  const note = notes("docs/migration-0.14.md");
  const before = new Set(baseline.valueExports);
  const added = [...exportsNow].filter((name) => !before.has(name)).sort();
  const removed = baseline.valueExports.filter((name) => !exportsNow.has(name));
  assert.deepEqual(added.filter((name) => !mentions(note, name)), [], "exports that arrived and the note never names");
  assert.deepEqual(removed.filter((name) => !mentions(note, name)), [], "exports that left and the note never names");
});
