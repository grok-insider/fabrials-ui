import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Checkbox,
  ChoiceGroup,
  ChoiceOption,
  FieldGroup,
  FieldLegend,
  FieldSet,
  FileInput,
  IconButton,
  InputGroup,
  InputGroupText,
  MultiSelect,
  NativeCheckbox,
  NativeRadio,
  NativeRadioGroup,
  Radio,
  RadioGroup,
  Slider,
  Switch,
  ThemeSwitcher,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "../../packages/ui/src/index";
import { keyShortcutsValue } from "../../packages/ui/src/shortcut";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();

test("icon button is named by aria-label, or by a hidden text node, never both", () => {
  const named = renderToStaticMarkup(<IconButton label="Rename" tooltip={false}><svg /></IconButton>);
  assert.match(named, /aria-label="Rename"/);
  assert.match(named, /data-size="icon"/);
  assert.match(named, /data-variant="ghost"/);
  assert.doesNotMatch(named, /title=/);
  const text = renderToStaticMarkup(<IconButton label="Rename" textName tooltip={false}><svg /></IconButton>);
  assert.doesNotMatch(text, /aria-label/);
  assert.match(text, /<span class="fui-sr-only">Rename<\/span>/);
  const keyed = renderToStaticMarkup(<IconButton label="Search" shortcut={["⌘", "K"]}><svg /></IconButton>);
  assert.match(keyed, /aria-keyshortcuts="Meta\+K"/);
  assert.equal(keyShortcutsValue("Esc"), "Escape");
  assert.equal(keyShortcutsValue(undefined), undefined);
});

test("a pressed button looks the same in every variant, at rest, under a pointer, while it is held and while it is off", () => {
  const pressed = declared(styles, '.fui-button[aria-pressed="true"]');
  assert.equal(pressed["--fui-button-press"], pressed["--fui-button-bg"]);
  for (const variant of ["accent", "outline", "secondary", "ghost", "link", "destructive"])
    for (const colour of Object.keys(declared(styles, `.fui-button:is([data-variant="${variant}"], .fui-button-${variant})`)).filter((name) => name.startsWith("--")))
      assert.ok(colour in pressed, `${colour} of ${variant} comes back when it is pressed`);
  // Being off takes the ink. What it says about the fill and the edge of a variant is for a button that is not pressed.
  const off = styleRules(styles).filter(({ selectors, declarations }) => /^\.fui-button.*:is\(:disabled, /.test(selectors[0]!) && declarations.some(([name]) => name.startsWith("--fui-button")));
  assert.equal(off.length, 2);
  for (const { selectors } of off) assert.match(selectors[0]!, /:not\(\[data-loading\], \[aria-pressed="true"\]\)$/);
});

test("toolbar renders one named toolbar with labelled groups, separators and text-node names", () => {
  const html = renderToStaticMarkup(
    <Toolbar aria-label="Message actions" variant="bar" sticky>
      <ToolbarGroup aria-label="Reply">
        <ToolbarButton label="Reply" reveal="early" variant="secondary"><svg /></ToolbarButton>
        <ToolbarButton label="Forward" tier="low"><svg /></ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator tier="low" />
      <ToolbarButton label="More actions" tier="overflow"><svg /></ToolbarButton>
    </Toolbar>,
  );
  assert.match(html, /role="toolbar"/);
  assert.match(html, /aria-label="Message actions"/);
  assert.match(html, /aria-orientation="horizontal"/);
  assert.match(html, /data-contain=""/);
  assert.match(html, /data-sticky=""/);
  assert.match(html, /role="group"[^>]*aria-label="Reply"|aria-label="Reply"[^>]*role="group"/);
  assert.match(html, /<span class="fui-toolbar-label">Reply<\/span>/);
  assert.match(html, /data-reveal="early"/);
  assert.match(html, /data-tier="low"/);
  assert.match(html, /data-tier="overflow"/);
  assert.match(html, /role="separator"/);
  // Roving focus: no button is a tab stop of its own on the server; the toolbar hands out its one tab stop when it mounts.
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 0);
  assert.equal((html.match(/tabindex="-1"/g) ?? []).length, 3);
  const plain = renderToStaticMarkup(<Toolbar aria-label="Formatting" />);
  assert.doesNotMatch(plain, /data-contain|data-sticky/);
});

test("file input shows its own label, never the browser's, and wires the description and error to the input", () => {
  const html = renderToStaticMarkup(
    <FileInput label="Choose a file" name="attachment" accept=".pdf" fileName="report.pdf" onClear={() => undefined} description="PDF, up to 5 MB" error="The file is too large" />,
  );
  assert.match(html, /<label class="fui-button fui-button-outline fui-button-size-default fui-file-input-button" data-variant="outline" data-size="default">/);
  assert.match(html, /<input[^>]*type="file"[^>]*class="fui-sr-only"|class="fui-sr-only"[^>]*type="file"/);
  assert.match(html, /name="attachment"/);
  assert.match(html, /accept="\.pdf"/);
  assert.match(html, /aria-invalid="true"/);
  const described = html.match(/aria-describedby="([^"]+)"/)?.[1].split(" ") ?? [];
  assert.equal(described.length, 3);
  for (const id of described) assert.match(html, new RegExp(`id="${id.replace(/[:]/g, "\\$&")}"`));
  assert.match(html, /role="alert"/);
  assert.match(html, /aria-label="Remove file"/);
  const bare = renderToStaticMarkup(<FileInput label="Choose a file" />);
  assert.doesNotMatch(bare, /fui-file-input-name|aria-describedby|Remove file/);
});

test("a field set that is off turns off every control in it, except what stands in its legend", () => {
  const inside = (
    <>
      <Checkbox aria-label="copy" />
      <NativeCheckbox aria-label="weekends" />
      <RadioGroup aria-label="when">
        <Radio aria-label="morning" value="morning" />
      </RadioGroup>
      <Slider aria-label="volume" />
      <ChoiceGroup aria-label="answer">
        <ChoiceOption value="a">Harbour</ChoiceOption>
      </ChoiceGroup>
      <InputGroup aria-label="address">
        <InputGroupText>https://</InputGroupText>
      </InputGroup>
    </>
  );
  /** The names of the controls that are off, in the order they are written. */
  const off = (html: string) => [...html.matchAll(/<(?:span|input|div)[^>]*aria-label="(\w+)"[^>]*>/g)].filter(([tag]) => /\sdata-disabled=|\sdisabled=|aria-disabled="true"/.test(tag)).map(([, name]) => name);
  const set = (props: { disabled?: boolean }, legend: string, children: React.ReactNode) => (
    <FieldSet {...props}>
      <FieldLegend>
        <Switch aria-label={legend} />
      </FieldLegend>
      {children}
    </FieldSet>
  );
  assert.deepEqual(new Set(off(renderToStaticMarkup(set({ disabled: true }, "reminders", inside)))), new Set(["copy", "weekends", "when", "morning", "volume", "answer", "address"]));
  assert.deepEqual(off(renderToStaticMarkup(set({}, "reminders", inside))), []);
  // A set inside: off with the outer one, its legend too; off on its own, its legend stays.
  const nested = (outer: boolean, inner: boolean) => new Set(off(renderToStaticMarkup(set({ disabled: outer }, "outer", set({ disabled: inner }, "inner", <Checkbox aria-label="copy" />)))));
  assert.deepEqual(nested(true, false), new Set(["inner", "copy"]));
  assert.deepEqual(nested(false, true), new Set(["copy"]));
});

test("field sets are real fieldsets and legends, and radios are native inputs a disabled fieldset covers", () => {
  const html = renderToStaticMarkup(
    <FieldSet disabled>
      <FieldLegend variant="label" divider={false}>Colour</FieldLegend>
      <FieldGroup layout="columns">a</FieldGroup>
    </FieldSet>,
  );
  assert.match(html, /^<fieldset data-slot="field-set" class="fui-fieldset" disabled="">/);
  assert.match(html, /<legend data-slot="field-legend" data-variant="label" class="fui-field-legend">Colour<\/legend>/);
  assert.match(html, /data-layout="columns"/);
  const divided = renderToStaticMarkup(<FieldLegend>Emails</FieldLegend>);
  assert.match(divided, /data-variant="title" data-divider=""/);

  const group = renderToStaticMarkup(
    <NativeRadioGroup legend="Label colour" layout="grid" name="unused" disabled>
      <NativeRadio name="colour" value="red" label="Red" defaultChecked />
      <NativeRadio name="colour" value="blue" label="Blue" />
    </NativeRadioGroup>,
  );
  assert.match(group, /<fieldset[^>]*class="fui-fieldset fui-native-radio-group"/);
  assert.match(group, /<legend[^>]*>Label colour<\/legend>/);
  assert.match(group, /type="radio"[^>]*name="colour"|name="colour"[^>]*type="radio"/);
  assert.match(group, /<label class="fui-choice fui-native-choice"><input class="fui-native-radio"/);
  assert.match(group, /data-layout="grid"/);
  assert.match(renderToStaticMarkup(<NativeRadioGroup legend="Hidden" hideLegend><i /></NativeRadioGroup>), /class="fui-field-legend fui-sr-only"/);
});

test("a field group's columns keep a field's width in a wide form: auto-fill, the free room at the end", () => {
  assert.equal(declared(styles, '.fui-field-group[data-layout="columns"]')["grid-template-columns"], "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))");
});

test("multi-select sums up its value in the trigger: the placeholder, one name, or the first name and how many more", () => {
  const options = [
    { value: "grok", label: "Grok" },
    { value: "claude", label: "Claude Code" },
    { value: "codex", label: "Codex" },
  ];
  const render = (value: string[]) =>
    renderToStaticMarkup(<MultiSelect id="providers" label="Providers" options={options} value={value} onValueChange={() => undefined} />);
  const empty = render([]);
  assert.match(empty, /<span class="fui-multi-select-label" id="providers-label">Providers<\/span>/);
  assert.match(empty, /aria-labelledby="providers-label"/);
  assert.match(empty, /id="providers"/);
  assert.match(empty, /data-placeholder=""/);
  assert.match(empty, /<span class="fui-multi-select-first">Any<\/span>/);
  const one = render(["claude"]);
  assert.doesNotMatch(one, /data-placeholder/);
  assert.match(one, /<span class="fui-multi-select-first">Claude Code<\/span><\/span>/);
  // Several: the first in the options' order, a soft count the eye reads and words a screen reader reads.
  const several = render(["codex", "grok"]);
  assert.match(several, /<span class="fui-multi-select-first">Grok<\/span><span aria-hidden="true" class="fui-multi-select-more">\+1<\/span><span class="fui-sr-only"> and 1 more<\/span>/);
});

test("a multi-select is a Select with a name over it: the same trigger and list, and none of the classes it drew its own with", () => {
  const field = declared(styles, ".fui-multi-select");
  assert.deepEqual([field["inline-size"], field["min-inline-size"], field["max-inline-size"]], ["fit-content", "10rem", "min(100%, 20rem)"]);
  assert.match(declared(styles, ".fui-menu")["min-width"], /var\(--anchor-width/);
  const html = renderToStaticMarkup(<MultiSelect id="p" label="Providers" options={[{ value: "a", label: "A" }]} size="sm" value={["a"]} onValueChange={() => undefined} />);
  assert.match(html, /<button [^>]*class="fui-input fui-select-trigger fui-multi-select-trigger"/);
  assert.match(html, /data-size="sm"/);
  assert.match(html, /<span aria-hidden="true" class="fui-select-icon">/);
  assert.doesNotMatch(styles, /fui-multi-select-(?:popup|list|item|box|name|icon|clear|footer)/);
  // Its rows tick a box at their start, so none keeps room for a tick at its end.
  assert.equal(declared(styles, '.fui-select-list[aria-multiselectable="true"] .fui-menu-item')["padding-inline-end"], "var(--fui-space-2)");
  // A value that is no longer an option still shows, and with nothing to choose the field is off.
  assert.match(renderToStaticMarkup(<MultiSelect id="p" label="Providers" options={[{ value: "a", label: "A" }]} value={["gone"]} onValueChange={() => undefined} />), /class="fui-multi-select-first">gone</);
  assert.match(renderToStaticMarkup(<MultiSelect id="p" label="Providers" options={[]} value={[]} onValueChange={() => undefined} />), /<button [^>]*disabled=""/);
});

test("segmented plates are placed by their four edges and slide leading edge first, only without reduced motion", () => {
  const toggles = declared(styles, ".fui-toggle-group[data-indicator]::before");
  assert.deepEqual([toggles.top, toggles.left, toggles.right, toggles.height], ["var(--fui-toggle-y)", "var(--fui-toggle-x)", "var(--fui-toggle-r)", "var(--fui-toggle-h)"]);
  const tabs = declared(styles, ".fui-tabs-plate");
  assert.deepEqual([tabs.top, tabs.left, tabs.right, tabs.height], ["var(--active-tab-top)", "var(--active-tab-left)", "var(--active-tab-right)", "var(--active-tab-height)"]);
  for (const [way, delay] of [["right", "40ms, 0ms"], ["left", "0ms, 40ms"]])
    for (const plate of [`.fui-toggle-group[data-direction="${way}"]::before`, `.fui-tabs-plate[data-activation-direction="${way}"]`]) {
      // The first two are the plate's start and end edges.
      assert.equal(declared(styles, plate, "(prefers-reduced-motion: no-preference)")["transition-delay"]?.split(", ").slice(0, 2).join(", "), delay, plate);
      assert.equal(declared(styles, plate)["transition-delay"], undefined, plate);
    }
  const segmented = renderToStaticMarkup(
    <ToggleGroup aria-label="Range" defaultValue={["7d"]}>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
    </ToggleGroup>,
  );
  assert.match(segmented, /class="fui-toggle-group"/);
});

test("native radio grid: the column floor is a custom property whose default is the old 9rem", () => {
  const grid = declared(styles, '.fui-native-radio-options[data-layout="grid"]');
  assert.deepEqual(grid, { "column-gap": "var(--fui-space-3)", "grid-template-columns": "repeat(auto-fit, minmax(min(100%, var(--fui-native-radio-min, 9rem)), 1fr))" });
  // Unused, the markup is what it was: no inline style, no extra attribute.
  const group = renderToStaticMarkup(<NativeRadioGroup legend="Colour" layout="grid"><i /></NativeRadioGroup>);
  assert.doesNotMatch(group, /style=/);
});

test("native checkbox keeps its bare markup, gains a mixed hook and an optional whole-row label", () => {
  const bare = renderToStaticMarkup(<NativeCheckbox name="a" />);
  assert.match(bare, /^<input class="fui-native-checkbox"/);
  assert.match(bare, /type="checkbox"/);
  assert.match(bare, /name="a"/);
  assert.doesNotMatch(bare, /<label|data-indeterminate/);
  const mixed = renderToStaticMarkup(<NativeCheckbox name="a" indeterminate />);
  assert.match(mixed, /data-indeterminate=""/);
  assert.doesNotMatch(mixed, /aria-checked/);
  assert.match(
    renderToStaticMarkup(<NativeCheckbox label="Select page" />),
    /<label class="fui-choice fui-native-choice"><input[^>]*type="checkbox"[^>]*\/><span class="fui-choice-words"><span id="[^"]+">Select page<\/span><\/span><\/label>/,
  );
});

test("the theme switcher is a small group unless it is given a size", () => {
  assert.match(renderToStaticMarkup(<ThemeSwitcher value="system" onValueChange={() => undefined} />), /data-size="sm"/);
  assert.match(renderToStaticMarkup(<ThemeSwitcher size="lg" value="dark" onValueChange={() => undefined} />), /data-size="lg"/);
});

test("loading turns native choices into neutral shapes without a tick, dash or dot, and a slider into its bare track", () => {
  const shape = declared(styles, '[data-fui-loading] > .fui-loading-content :is(.fui-native-checkbox, .fui-native-radio):not(:where([data-skeleton="keep"], [data-skeleton="keep"] *))');
  assert.equal(shape.appearance, "none !important");
  assert.equal(shape["background-color"], "var(--fui-skeleton-surface) !important");
  // The rule of the neutral shapes, and the one that empties them.
  const shapes = styleRules(styles).flatMap(({ selectors }) => selectors).filter((selector) => selector.includes('[data-skeleton="fill"]'));
  assert.deepEqual(shapes.map((selector) => selector.includes(".fui-slider-track,")), [true, true]);
});

test("a toolbar's heights are in px, 44 for a finger, and tiers and reveals answer to a container", () => {
  const heights = (selector: string, ...context: string[]) => ["-xs", "-sm", "", "-lg"].map((size) => declared(styles, selector, ...context)[`--fui-control-height${size}`]);
  assert.deepEqual(heights(".fui-toolbar"), ["28px", "32px", "40px", "44px"]);
  // The density says the token to the page's text; the toolbar says it again in px, and a finger wins over both.
  for (const bar of [".fui-toolbar", '[data-density="compact"] .fui-toolbar']) assert.deepEqual(heights(bar, "(pointer: coarse)").slice(0, 3), ["44px", "44px", "44px"], bar);
  const narrow = "@container (max-width: 33.99rem)";
  assert.equal(declared(styles, '.fui-toolbar-button[data-tier="low"]', narrow).display, "none");
  // Without any size container the overflow trigger stays hidden, so the low items and the menu are never both shown; in a narrow
  // one the container's rule is the last, or the default would beat it.
  const overflow = styleRules(styles).filter(({ selectors }) => selectors.includes('.fui-toolbar-button[data-tier="overflow"]'));
  assert.deepEqual(overflow.map(({ at, declarations }) => [...at, Object.fromEntries(declarations).display]), [["none"], [narrow, "inline-flex"]]);
  for (const [name, width] of [["early", "40"], ["middle", "52"], ["late", "76"]])
    assert.equal(declared(styles, `.fui-toolbar-button[data-reveal="${name}"]`, `@container (min-width: ${width}rem)`)["aspect-ratio"], "auto", name);
  assert.deepEqual(declared(styles, ".fui-toolbar[data-contain]"), { container: "fui-toolbar / inline-size", "inline-size": "100%" });
});

test("the menu row label rule costs no specificity and skips a count, a state, a tag and a picture", () => {
  const label = `:where(.fui-sidebar-menu-button, .fui-sidebar-menu-sub-button) > :where(span:not(.fui-sidebar-menu-badge, .fui-badge, .fui-status, .fui-avatar, .fui-editable-text, [data-slot="badge"]))`;
  assert.equal(declared(styles, label)["text-overflow"], "ellipsis");
});

test("native select: the chevron is the control's quiet ink, flips for rtl, survives being off and gives way to the native arrow in forced colors", () => {
  const select = ".fui-input.fui-native-select";
  const base = declared(styles, select);
  // Two strokes of linear-gradient, because a data URI cannot read a token.
  assert.equal(base["background-image"].match(/linear-gradient\(/g)?.length, 2);
  assert.equal(base["--fui-chevron"], "var(--fui-quiet, var(--muted-foreground))");
  assert.doesNotMatch(Object.values(base).join(" "), /url\(/);
  // Every measure of it grows with the text, the weight of its line too.
  assert.doesNotMatch(Object.values(base).join(" "), /px/);
  // The control's end is physical in background-position: rtl places the two strokes again, at the inline end (the left).
  const strokes = (selector: string) => declared(styles, selector)["background-position"].split(", ");
  assert.deepEqual(strokes(select), ["right calc(var(--fui-chevron-end) + 0.3125rem) center", "right var(--fui-chevron-end) center"]);
  assert.deepEqual(strokes(`${select}:dir(rtl)`), ["left var(--fui-chevron-end) center", "left calc(var(--fui-chevron-end) + 0.3125rem) center"]);
  // What is off or only read changes the colour of the fill and nothing else: the shorthand would take the chevron with it.
  for (const fill of [".fui-input:is(:disabled, [data-disabled])", ".fui-input[readonly]"]) {
    assert.equal(declared(styles, fill)["background-color"], "var(--fui-fill)", fill);
    assert.equal(declared(styles, fill).background, undefined, fill);
  }
  // A forced palette has no ink for a gradient, so the browser draws its native arrow.
  assert.deepEqual(declared(styles, select, "(forced-colors: active)"), { appearance: "auto", "background-image": "none" });
});
