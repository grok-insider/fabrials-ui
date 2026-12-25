import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import * as ui from "../../packages/ui/src/index";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxValue,
} from "../../packages/ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
/** The rules that name a part of the combobox, in whichever family they stand. */
const own = styleRules(styles).filter((rule) => rule.selectors.some((selector) => selector.includes(".fui-combobox")));
const tag = (html: string, pattern: RegExp) => {
  const found = html.match(pattern);
  assert.ok(found, `no ${pattern} in ${html}`);
  return found[0];
};

const ITEMS = ["North", "South"];

test("the field is an input group: the input takes the props, the box takes the class, and the keys are named", () => {
  const html = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS}>
      <ComboboxInput id="workspace" placeholder="Choose one" className="wide" aria-describedby="hint" />
    </ComboboxRoot>,
  );
  const group = tag(html, /<div [^>]*data-slot="combobox-field"[^>]*>/);
  assert.match(group, /role="group"/);
  assert.match(group, /class="fui-input-group fui-combobox-field wide"/);
  const input = tag(html, /<input [^>]*data-slot="combobox-input"[^>]*>/);
  assert.match(input, /role="combobox"/);
  assert.match(input, /id="workspace"/);
  assert.match(input, /placeholder="Choose one"/);
  assert.match(input, /aria-describedby="hint"/);
  assert.match(input, /aria-expanded="false"/);
  assert.match(input, /class="fui-input fui-input-group-control fui-combobox-input"/);
  const trigger = tag(html, /<button [^>]*data-slot="combobox-trigger"[^>]*>/);
  assert.match(trigger, /aria-label="Show options"/);
  assert.match(trigger, /type="button"/);
  assert.match(trigger, /class="fui-button fui-combobox-key"/);
  // The clear key is opt-in, and there is nothing to clear yet.
  assert.doesNotMatch(html, /combobox-clear/);
  // The input comes first, then the keys: the box reads input, clear, trigger.
  assert.ok(html.indexOf("combobox-input") < html.indexOf("combobox-trigger"));
});

test("showClear adds the clear key while there is a value; both keys take their names from props and go with the field when it is off", () => {
  const html = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS} defaultValue="North">
      <ComboboxInput showClear clearLabel="Vaciar" triggerLabel="Ver opciones" disabled />
    </ComboboxRoot>,
  );
  const clear = tag(html, /<button [^>]*data-slot="combobox-clear"[^>]*>/);
  assert.match(clear, /aria-label="Vaciar"/);
  assert.match(clear, /disabled=""/);
  assert.match(clear, /class="fui-button fui-combobox-key"/);
  const trigger = tag(html, /<button [^>]*data-slot="combobox-trigger"[^>]*>/);
  assert.match(trigger, /aria-label="Ver opciones"/);
  assert.match(trigger, /disabled=""/);
  assert.match(tag(html, /<input [^>]*data-slot="combobox-input"[^>]*>/), /disabled=""[^>]*value="North"|value="North"[^>]*disabled=""/);
  assert.ok(html.indexOf("combobox-clear") < html.indexOf("combobox-trigger"), "the clear key sits before the trigger");
  const empty = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS}>
      <ComboboxInput showClear />
    </ComboboxRoot>,
  );
  assert.doesNotMatch(empty, /combobox-clear/);
  const bare = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS}>
      <ComboboxInput showTrigger={false} />
    </ComboboxRoot>,
  );
  assert.doesNotMatch(bare, /<button/);
});

test("the keys draw their own mark unless given one", () => {
  const html = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS} defaultValue="North">
      <ComboboxTrigger aria-label="Open" />
      <ComboboxClear aria-label="Reset">reset</ComboboxClear>
    </ComboboxRoot>,
  );
  assert.match(html, /data-slot="combobox-trigger"[^>]*><svg [^>]*lucide-chevron-down[^>]*aria-hidden="true"/);
  assert.match(html, /data-slot="combobox-clear"[^>]*>reset<\/button>/);
});

test("several values are chips in the same box, each with a named key that removes it, before the input", () => {
  const html = renderToStaticMarkup(
    <ComboboxRoot multiple items={ITEMS} defaultValue={["North", "South"]}>
      <ComboboxChips className="wide">
        <ComboboxValue>
          {(values: string[]) => (
            <>
              {values.map((value) => (
                <ComboboxChip key={value} removeLabel={`Remove ${value}`}>
                  {value}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput placeholder="Add" />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
    </ComboboxRoot>,
  );
  const group = tag(html, /<div [^>]*data-slot="combobox-chips"[^>]*>/);
  assert.match(group, /role="group"/);
  assert.match(group, /class="fui-input-group fui-combobox-field wide"/);
  assert.match(html, /data-slot="combobox-chips"[^>]*><div [^>]*class="fui-combobox-chips"/);
  assert.equal(html.match(/data-slot="combobox-chip"/g)?.length, 2);
  assert.match(html, /<button [^>]*aria-label="Remove North"[^>]*class="fui-combobox-chip-remove"|<button [^>]*class="fui-combobox-chip-remove"[^>]*aria-label="Remove North"/);
  const input = tag(html, /<input [^>]*data-slot="combobox-chips-input"[^>]*>/);
  assert.match(input, /class="fui-input fui-input-group-control fui-combobox-chips-input"/);
  assert.ok(html.lastIndexOf("combobox-chip-remove") < html.indexOf("combobox-chips-input"));
  // The key that opens the list is the box's own, beside the chips and not one of them.
  assert.match(html, /<\/div><button [^>]*aria-label="Show options"[^>]*data-slot="combobox-trigger"|<\/div><button [^>]*data-slot="combobox-trigger"[^>]*aria-label="Show options"/);
  const quiet = renderToStaticMarkup(
    <ComboboxRoot multiple items={ITEMS} defaultValue={["North"]}>
      <ComboboxChips showTrigger={false}>
        <ComboboxChip showRemove={false}>North</ComboboxChip>
      </ComboboxChips>
    </ComboboxRoot>,
  );
  assert.doesNotMatch(quiet, /<button/);
  assert.match(
    renderToStaticMarkup(
      <ComboboxRoot multiple items={ITEMS} defaultValue={["North"]}>
        <ComboboxChips triggerLabel="Ver opciones">
          <ComboboxChip>North</ComboboxChip>
        </ComboboxChips>
      </ComboboxRoot>,
    ),
    /aria-label="Remove".*aria-label="Ver opciones"/,
  );
});

test("the list is a portal: closed, nothing of it is in the server markup", () => {
  const html = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS}>
      <ComboboxInput />
      <ComboboxContent>
        <ComboboxEmpty>No matches.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>,
  );
  assert.doesNotMatch(html, /fui-menu|role="listbox"|role="option"|No matches/);
});

test("Combobox is the root under shadcn's name and still carries the dotted parts", () => {
  const flat = renderToStaticMarkup(
    <Combobox items={ITEMS} defaultValue="South">
      <ComboboxInput />
    </Combobox>,
  );
  const root = renderToStaticMarkup(
    <ComboboxRoot items={ITEMS} defaultValue="South">
      <ComboboxInput />
    </ComboboxRoot>,
  );
  const ids = (html: string) => html.replace(/_r_\w+_/g, "id");
  assert.equal(ids(flat), ids(root));
  assert.match(flat, /value="South"/);
  // Every Base UI part, with the five that carry a class.
  for (const name of Object.keys(BaseCombobox)) assert.ok(name in Combobox, `Combobox.${name} is gone`);
  assert.equal(Combobox.Root, BaseCombobox.Root);
  assert.equal(Combobox.Portal, BaseCombobox.Portal);
  assert.equal(Combobox.Positioner, BaseCombobox.Positioner);
  assert.equal(Combobox.Empty, BaseCombobox.Empty);
  assert.equal(Combobox.List, BaseCombobox.List);
  for (const part of ["Input", "Popup", "Item", "Chips", "Chip"] as const) assert.notEqual(Combobox[part], BaseCombobox[part], `Combobox.${part} lost its class`);
  const dotted = renderToStaticMarkup(
    <Combobox.Root items={ITEMS}>
      <Combobox.Input placeholder="Filter" />
      <Combobox.Chips>
        <Combobox.Chip>North</Combobox.Chip>
      </Combobox.Chips>
    </Combobox.Root>,
  );
  assert.match(dotted, /<input [^>]*class="fui-input"/);
  assert.match(dotted, /class="fui-combobox-chips"/);
  assert.match(dotted, /class="fui-combobox-chip"/);
  // Base UI's own root must not have gained our parts.
  assert.equal("Popup" in BaseCombobox.Root, false);
});

test("the package exports every name of shadcn's combobox, so a shim covers it", () => {
  const snapshot = JSON.parse(readFileSync(new URL("../../apps/site/registry/shims/shadcn-exports.json", import.meta.url), "utf8")) as { items: Record<string, string[]> };
  const names = snapshot.items.combobox!;
  assert.ok(names.includes("Combobox") && names.includes("useComboboxAnchor"));
  for (const name of names) assert.ok(name in ui, `@fabrials/ui does not export ${name}`);
  assert.equal(typeof ui.Combobox, "function");
  assert.equal(ComboboxGroup, BaseCombobox.Group);
  assert.equal(ComboboxCollection, BaseCombobox.Collection);
  assert.equal(ComboboxValue, BaseCombobox.Value);
});

test("the keys are the library's own small keys, a chip is a FilterChip's twin, and nothing is a fill alone in forced colors", () => {
  // Size, fill and reach come from the button; the combobox places the key and quiets its ink.
  assert.deepEqual(Object.keys(declared(styles, ".fui-combobox-key")).sort(), ["color", "flex", "margin-inline-end"]);
  for (const part of ["", "-remove"])
    for (const { selectors, at } of styleRules(styles).filter((rule) => rule.selectors.includes(`.fui-filter-chip${part}`)))
      assert.ok(selectors.includes(`.fui-combobox-chip${part}`), `.fui-filter-chip${part} is drawn apart, ${at}`);
  assert.equal(declared(styles, ".fui-combobox-chip-remove::before", "(max-width: 767px), (pointer: coarse)").inset, "calc((100% - 2.75rem) / 2)");
  for (const { selectors, at, declarations } of own)
    if (String(selectors).includes(":hover") && !/hover: hover|forced-colors/.test(String(at))) assert.fail(`${selectors} answers a hover where nothing hovers: ${declarations}`);
  for (const marked of [".fui-combobox-item[data-highlighted]", ".fui-combobox-chip:is([data-highlighted], :focus-visible)"])
    assert.equal(declared(styles, marked, "(forced-colors: active)").outline, "2px solid Highlight", marked);
  assert.equal(declared(styles, ".fui-combobox-chip", "(forced-colors: active)").border, "1px solid");
});

test("the chips box grows by wrapping, its input keeps room to type, and the empty line only takes space when it speaks", () => {
  const chips = declared(styles, ".fui-combobox-field > .fui-combobox-chips");
  assert.equal(chips.flex, "1");
  assert.equal(chips["min-inline-size"], "0");
  const input = declared(styles, ".fui-input.fui-combobox-chips-input");
  assert.equal(input.flex, "1 1 4rem");
  assert.equal(input["min-inline-size"], "4rem");
  assert.deepEqual(declared(styles, ".fui-input.fui-combobox-chips-input:not([placeholder])", "(field-sizing: content)"), { "field-sizing": "content", "flex-basis": "auto", "min-inline-size": "1.5rem" });
  assert.equal(declared(styles, ".fui-combobox-chip:is([data-highlighted], :focus-visible)").outline, "2px solid var(--fui-focus)");
  const empty = declared(styles, ".fui-combobox-empty:not(:empty)");
  assert.equal(empty.padding, "var(--fui-space-1-5) var(--fui-space-2)");
  assert.equal(empty.color, "var(--muted-foreground)");
  for (const { selectors, declarations } of own) {
    assert.ok(!selectors.includes(".fui-combobox-empty"), "the line has no rule that holds while it is empty");
    // Logical properties only, in every rule that names a part of the combobox.
    for (const [property] of declarations) assert.doesNotMatch(property, /\b(margin|padding|border)-(left|right|top|bottom)\b|^(left|right|width|height)$/, String(selectors));
  }
});
