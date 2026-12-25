import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  DitherCanvas,
  EditableText,
  LabelsProvider,
  OnScreenKeyboard,
  SidebarAccount,
  SidebarInset,
  SidebarInsetContent,
  SidebarInsetHeader,
  SidebarProvider,
} from "../../packages/ui/src/index";
import { backspaceAtCaret, insertAtCaret } from "../../packages/ui/src/caret";
import { commitDecision } from "../../packages/ui/src/editable-text-logic";
import { neighbourKey, type KeyBox } from "../../packages/ui/src/key-nav";
import {
  containFit,
  coverFit,
  desaturate,
  ditherLumaToRamp,
  ditherToRamp,
  luma,
  toneLuma,
  type Rgb,
} from "../../packages/ui/src/dither";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const attribute = (html: string, name: string) => html.match(new RegExp(`${name}="([^"]*)"`))?.[1];

// ------------------------------------------------------------------------------------------------------------- the caret

test("a key goes in at the caret, replacing what was selected", () => {
  assert.deepEqual(insertAtCaret("hola", 2, 2, "l"), { value: "holla", caret: 3 });
  assert.deepEqual(insertAtCaret("hola", 1, 3, "ey"), { value: "heya", caret: 3 });
  assert.deepEqual(insertAtCaret("abc", 0, 0, "x"), { value: "xabc", caret: 1 });
  assert.deepEqual(insertAtCaret("abc", 3, 3, "!"), { value: "abc!", caret: 4 });
  assert.deepEqual(insertAtCaret("", null, null, "x"), { value: "x", caret: 1 });
  assert.deepEqual(insertAtCaret("abc", null, null, "x"), { value: "abcx", caret: 4 });
  // A selection given backwards, or outside the text, is clamped.
  assert.deepEqual(insertAtCaret("abc", 3, 1, "-"), { value: "a-", caret: 2 });
  assert.deepEqual(insertAtCaret("abc", 9, 12, "-"), { value: "abc-", caret: 4 });
  assert.deepEqual(insertAtCaret("كِتَاب", 0, 0, "و"), { value: "وكِتَاب", caret: 1 });
});

test("backspace takes the selection, or a whole character with its marks, in an engine without Intl.Segmenter too", () => {
  const { Segmenter } = Intl;
  for (const engine of [Segmenter, undefined]) {
    Object.assign(Intl, { Segmenter: engine });
    try {
      assert.deepEqual(backspaceAtCaret("hola", 4, 4), { value: "hol", caret: 3 });
      assert.deepEqual(backspaceAtCaret("hello", 1, 4), { value: "ho", caret: 1 });
      assert.deepEqual(backspaceAtCaret("abc", 0, 0), { value: "abc", caret: 0 });
      assert.deepEqual(backspaceAtCaret("", 0, 0), { value: "", caret: 0 });
      assert.deepEqual(backspaceAtCaret("abc", null, null), { value: "ab", caret: 2 });
      // A letter goes with its vowel mark, and a caret between the two takes both.
      assert.deepEqual(backspaceAtCaret("بَ", 2, 2), { value: "", caret: 0 });
      assert.deepEqual(backspaceAtCaret("بَ", 1, 1), { value: "", caret: 0 });
      assert.deepEqual(backspaceAtCaret("كِتَاب", 6, 6), { value: "كِتَا", caret: 5 });
      // An emoji made of several, a surrogate pair and a variation selector each stay whole, and so does what stands after them.
      assert.deepEqual(backspaceAtCaret("👨‍👩‍👧", 8, 8), { value: "", caret: 0 });
      assert.deepEqual(backspaceAtCaret("a😀", 3, 3), { value: "a", caret: 1 });
      assert.deepEqual(backspaceAtCaret("❤️\nb", 2, 2), { value: "\nb", caret: 0 });
    } finally {
      Object.assign(Intl, { Segmenter });
    }
  }
});

// -------------------------------------------------------------------------------------------------------- the picture

test("cover crops the overflow evenly; contain letterboxes the whole picture", () => {
  assert.deepEqual(coverFit({ width: 320, height: 200 }, { width: 100, height: 100 }), { sx: 60, sy: 0, sw: 200, sh: 200 });
  assert.deepEqual(coverFit({ width: 100, height: 100 }, { width: 200, height: 100 }), { sx: 0, sy: 25, sw: 100, sh: 50 });
  assert.deepEqual(coverFit({ width: 100, height: 100 }, { width: 100, height: 100 }), { sx: 0, sy: 0, sw: 100, sh: 100 });
  assert.deepEqual(containFit({ width: 320, height: 200 }, { width: 100, height: 100 }), { dx: 0, dy: 18.75, dw: 100, dh: 62.5 });
  assert.deepEqual(containFit({ width: 100, height: 100 }, { width: 200, height: 100 }), { dx: 50, dy: 0, dw: 100, dh: 100 });
  // A picture with no size, or a box with none, draws nothing rather than throwing.
  assert.deepEqual(coverFit({ width: 0, height: 0 }, { width: 10, height: 10 }), { sx: 0, sy: 0, sw: 0, sh: 0 });
  assert.deepEqual(containFit({ width: 10, height: 10 }, { width: 0, height: 10 }), { dx: 0, dy: 0, dw: 0, dh: 0 });
});

test("a tone maps brightness into a readable range", () => {
  assert.equal(toneLuma(0), 0);
  assert.equal(toneLuma(255), 255);
  assert.equal(toneLuma(128), 128);
  assert.equal(toneLuma(0, { min: 40, max: 210 }), 40);
  assert.equal(toneLuma(255, { min: 40, max: 210 }), 210);
  assert.equal(toneLuma(128, { min: 40, max: 210 }), 125);
  // Contrast stretches around the middle, and clamps at both ends.
  assert.equal(toneLuma(170, { contrast: 2 }), 212);
  assert.equal(toneLuma(255, { contrast: 2 }), 255);
  assert.equal(toneLuma(0, { contrast: 2 }), 0);
  assert.equal(toneLuma(85, { contrast: 2 }), 42);
  assert.equal(toneLuma(128, { contrast: 0 }), 128);
  assert.equal(toneLuma(Number.NaN), 0);
  assert.equal(toneLuma(-20, { min: 10, max: 20 }), 10);
  assert.equal(toneLuma(999, { min: 10, max: 20 }), 20);
});

test("desaturate pulls a colour toward its own grey", () => {
  assert.deepEqual(desaturate([200, 100, 50], 1), [118, 118, 118]);
  assert.deepEqual(desaturate([200, 100, 50], 0), [200, 100, 50]);
  assert.deepEqual(desaturate([200, 100, 50], 0.5), [159, 109, 84]);
  assert.deepEqual(desaturate([200, 100, 50], 2), [118, 118, 118]);
  assert.deepEqual(desaturate([200, 100, 50], Number.NaN), [200, 100, 50]);
});

test("luma reads a colour or three channels alike", () => {
  assert.equal(luma([100, 100, 100]), 100);
  assert.equal(luma(100, 100, 100), 100);
  assert.equal(luma(255, 0, 0), 63);
  assert.equal(luma([255, 255, 255]), 255);
});

test("a picture dithered onto a ramp by position uses the ramp's colours and nothing else", () => {
  const ramp: Rgb[] = [
    [0, 0, 0],
    [255, 255, 255],
  ];
  const grey = (values: number[]) => {
    const data = new Uint8ClampedArray(values.length * 4);
    values.forEach((value, at) => {
      data[at * 4] = data[at * 4 + 1] = data[at * 4 + 2] = value;
      data[at * 4 + 3] = 255;
    });
    return data;
  };
  const pixelsOf = (data: Uint8ClampedArray) =>
    [...data.values()].reduce<Rgb[]>((all, value, at) => {
      if (at % 4 === 0) all.push([value, data[at + 1]!, data[at + 2]!]);
      return all;
    }, []);
  // The ends of the ramp are the ends of the picture.
  const ends = grey([0, 255, 0, 255]);
  ditherLumaToRamp(ends, 4, ramp);
  assert.deepEqual(pixelsOf(ends), [[0, 0, 0], [255, 255, 255], [0, 0, 0], [255, 255, 255]]);
  // Halfway, the Bayer threshold decides per dot: both colours appear, and no third one.
  const mid = grey(new Array<number>(64).fill(128));
  ditherLumaToRamp(mid, 8, ramp);
  assert.deepEqual([...new Set(pixelsOf(mid).map((pixel) => pixel.join(",")))].sort(), ["0,0,0", "255,255,255"]);
  // And two colours are the least it takes: one is a mistake, not a picture.
  assert.throws(() => ditherLumaToRamp(grey([0]), 1, [[0, 0, 0]]), /at least two/);
  // The brightness path keeps the same promise: ramp colours only.
  const bright = grey([90, 140, 200, 250]);
  ditherToRamp(bright, 4, ramp);
  for (const [r] of pixelsOf(bright)) assert.ok(r === 0 || r === 255, String(r));
});

// ------------------------------------------------------------------------------------------------ the keyboard's geometry

/** Three rows of three keys, 32 px square, 8 px apart. */
const GRID: KeyBox[] = Array.from({ length: 9 }, (_, at) => ({
  x: (at % 3) * 40,
  y: Math.floor(at / 3) * 40,
  width: 32,
  height: 32,
}));

test("the arrows take the focus by what is on screen", () => {
  assert.equal(neighbourKey(GRID, 4, "up"), 1);
  assert.equal(neighbourKey(GRID, 4, "down"), 7);
  assert.equal(neighbourKey(GRID, 4, "previous"), 3);
  assert.equal(neighbourKey(GRID, 4, "next"), 5);
  assert.equal(neighbourKey(GRID, 0, "previous"), -1);
  assert.equal(neighbourKey(GRID, 8, "next"), -1);
  assert.equal(neighbourKey(GRID, 0, "up"), -1);
  assert.equal(neighbourKey(GRID, 8, "down"), -1);
  // Home and End stay in the key's own row.
  assert.equal(neighbourKey(GRID, 7, "home"), 6);
  assert.equal(neighbourKey(GRID, 6, "end"), 8);
  assert.equal(neighbourKey(GRID, 6, "home"), -1);
  // A key with the same centre does not count as the key below it.
  assert.equal(neighbourKey([{ x: 0, y: 0, width: 32, height: 32 }, { x: 0, y: 0, width: 32, height: 32 }], 0, "down"), -1);
  assert.equal(neighbourKey([], 0, "down"), -1);
});

test("the key below is the one nearest the middle, not the next in the markup", () => {
  // A bottom row with a space bar in the middle and a key each side; the key above the bar's right half finds the bar.
  const rows: KeyBox[] = [
    { x: 0, y: 0, width: 40, height: 32 },
    { x: 48, y: 0, width: 40, height: 32 },
    { x: 0, y: 40, width: 36, height: 32 },
    { x: 44, y: 40, width: 140, height: 32 },
  ];
  assert.equal(neighbourKey(rows, 0, "down"), 2);
  assert.equal(neighbourKey(rows, 1, "down"), 3);
  assert.equal(neighbourKey(rows, 3, "up"), 1);
  assert.equal(neighbourKey(rows, 2, "next"), 3);
  // A row half a key aside: two keys are equally far, and the first of them is taken, whichever way a browser rounds.
  for (const noise of [-0.01, 0, 0.01]) {
    const aside: KeyBox[] = [0, 40, 80].map((x) => ({ x, y: 0, width: 32, height: 32 })).concat([20 + noise, 60].map((x) => ({ x, y: 40, width: 32, height: 32 })));
    assert.equal(neighbourKey(aside, 1, "down"), 3);
    assert.equal(neighbourKey(aside, 3, "up"), 0);
  }
});

// -------------------------------------------------------------------------------------------------- the commit decision

test("a title that did not change, or came out empty, calls nobody", () => {
  assert.deepEqual(commitDecision("  hola  ", "hola"), { kind: "unchanged" });
  assert.deepEqual(commitDecision("hola", "hola"), { kind: "unchanged" });
  assert.deepEqual(commitDecision("", "hola"), { kind: "empty" });
  assert.deepEqual(commitDecision("   ", "hola"), { kind: "empty" });
  assert.deepEqual(commitDecision("", ""), { kind: "empty" });
  assert.deepEqual(commitDecision("  nuevo ", "hola"), { kind: "commit", value: "nuevo" });
  assert.deepEqual(commitDecision("hola!", "hola"), { kind: "commit", value: "hola!" });
  assert.deepEqual(commitDecision("  كتاب  ", "كتاب"), { kind: "unchanged" });
});

// ------------------------------------------------------------------------------------------------------- the markup

function account(extra = "") {
  return renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarAccount email="ada@harbour.test" name="Ada Lovelace">
        <a href="#settings">Settings</a>
      </SidebarAccount>
      {extra}
    </SidebarProvider>,
  );
}

test("the account row is a sidebar row: one named button with the picture, the name and the second line", () => {
  const html = account();
  assert.match(html, /<button[^>]*class="fui-sidebar-menu-button fui-sidebar-account-trigger"/);
  assert.equal(attribute(html, "data-size"), "lg");
  assert.equal(attribute(html, "aria-label"), "Account menu for Ada Lovelace");
  assert.equal(attribute(html, "type"), "button");
  assert.match(html, /data-slot="avatar"/);
  assert.match(html, /Ada Lovelace/);
  assert.match(html, /ada@harbour\.test/);
  assert.match(html, /lucide-chevrons-up-down/);
  // The name takes its own direction and the row is not the current page.
  assert.match(html, /class="fui-sidebar-account-name" dir="auto" title=/);
  assert.doesNotMatch(html, /data-active/);
  // Closed: no menu in the markup.
  assert.doesNotMatch(html, /fui-menu/);
});

test("the account row without a name says it is an account, and takes the current row's plate when asked", () => {
  const empty = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarAccount />
    </SidebarProvider>,
  );
  assert.equal(attribute(empty, "aria-label"), "Account menu for Account");
  const active = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarAccount active email="beacon@harbour.test" name="Beacon Operations" />
    </SidebarProvider>,
  );
  assert.equal(attribute(active, "aria-current"), "page");
  // With no second line to add, the email is not repeated under the name.
  assert.equal((active.match(/>beacon@harbour\.test</g) ?? []).length, 1);
  // The row cuts a long address: its title has it whole.
  assert.match(active, /class="fui-sidebar-account-email" dir="auto" title="beacon@harbour\.test"/);
  assert.match(active, /class="fui-sidebar-account-name" dir="auto" title="Beacon Operations"/);
});

test("the labels of the account row are the host's", () => {
  const html = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarAccount email="ada@harbour.test" labels={{ trigger: (name) => `Menú de ${name}` }} name="Ada" />
    </SidebarProvider>,
  );
  assert.equal(attribute(html, "aria-label"), "Menú de Ada");
});

test("the bar names the app, and its title is a heading only when asked", () => {
  const plain = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarInset>
        <SidebarInsetHeader title="Reports" triggerLabel="Open the navigation" />
      </SidebarInset>
    </SidebarProvider>,
  );
  assert.match(plain, /data-slot="sidebar-inset-header"/);
  assert.equal(attribute(plain, "data-visibility"), "mobile");
  assert.match(plain, /<span class="fui-sidebar-inset-title" dir="auto">Reports<\/span>/);
  assert.match(plain, /<span class="fui-sr-only">Open the navigation<\/span>/);
  assert.match(plain, /data-slot="sidebar-inset-header-actions"/);

  const heading = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarInset>
        <SidebarInsetHeader headingLevel={1} title="Reports" visibility="always" />
      </SidebarInset>
    </SidebarProvider>,
  );
  assert.match(heading, /<h1 class="fui-sidebar-inset-title" dir="auto">Reports<\/h1>/);
  assert.equal(attribute(heading, "data-visibility"), "always");
});

test("a framed inset scrolls inside, and its skip link goes to the content part", () => {
  const html = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarInset frame skipLabel="Skip to content">
        <SidebarInsetHeader title="Reports" />
        <SidebarInsetContent>the reports</SidebarInsetContent>
      </SidebarInset>
    </SidebarProvider>,
  );
  assert.match(html, /data-frame="true"/);
  assert.match(html, /class="fui-skip-link" href="#main-content"/);
  assert.match(html, /data-slot="sidebar-inset-content" id="main-content" tabindex="-1"/);
  const plain = renderToStaticMarkup(
    <SidebarProvider keyboardShortcut={false} persist={false}>
      <SidebarInset>nothing</SidebarInset>
    </SidebarProvider>,
  );
  assert.doesNotMatch(plain, /fui-skip-link|data-frame/);
});

test("a title renamed in place shows the text, or the field, or that a commit is still going", () => {
  const display = renderToStaticMarkup(<EditableText label="Rename chat" onCommit={() => undefined} value="Harbour" />);
  assert.match(display, /class="fui-editable-text-value" dir="auto"/);
  assert.match(display, /Harbour/);
  assert.doesNotMatch(display, /<input/);

  const editing = renderToStaticMarkup(<EditableText defaultEditing label="Rename chat" onCommit={() => undefined} value="Harbour" />);
  assert.match(editing, /<input[^>]*aria-label="Rename chat"/);
  assert.match(editing, /value="Harbour"/);
  assert.match(editing, /data-editing="true"/);

  const pending = renderToStaticMarkup(<EditableText label="Rename chat" onCommit={() => undefined} pending value="Harbour" />);
  assert.match(pending, /data-pending="true"/);
  assert.match(pending, /aria-busy="true"/);
  assert.match(pending, /role="status"/);
  assert.match(pending, /Saving/);
});

test("the pencil is a named key, and the text is a tab stop only when it starts the edit itself", () => {
  const withTrigger = renderToStaticMarkup(<EditableText label="Rename chat" onCommit={() => undefined} showTrigger triggerLabel="Rename the chat" value="Harbour" />);
  assert.match(withTrigger, /aria-label="Rename the chat"/);
  assert.match(withTrigger, /data-slot="editable-text-trigger"/);
  // Beside the pencil the text is only text, even when a double click on it opens the field too.
  for (const startOn of ["none", "doubleClick"] as const)
    assert.match(
      renderToStaticMarkup(<EditableText onCommit={() => undefined} showTrigger startOn={startOn} truncate={false} value="Harbour" />),
      /<span class="fui-editable-text-value" dir="auto">Harbour<\/span>/,
    );
  // With none it is the keyboard's way in, so it is a button, and it says what it does.
  const byDouble = renderToStaticMarkup(<EditableText label="Rename chat" onCommit={() => undefined} startOn="doubleClick" value="Harbour" />);
  assert.match(byDouble, /<span class="fui-editable-text-value" dir="auto" role="button" tabindex="0" aria-description="Rename chat">/);
});

test("the keyboard is one toolbar with one tab stop and a name for every key", () => {
  const html = renderToStaticMarkup(
    <OnScreenKeyboard
      dir="rtl"
      label="Arabic keyboard"
      rows={[
        [{ value: "ض" }, { value: "ص", name: "sad" }],
        [{ value: " ", kind: "space", width: 4 }, { value: "", kind: "backspace" }],
      ]}
    />,
  );
  assert.match(html, /role="toolbar"/);
  assert.equal(attribute(html, "aria-label"), "Arabic keyboard");
  assert.match(html, /dir="rtl"/);
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 1);
  assert.equal((html.match(/tabindex="-1"/g) ?? []).length, 3);
  assert.match(html, /aria-label="sad"/);
  assert.match(html, /aria-label="Space"/);
  assert.match(html, /aria-label="Backspace"/);
  assert.match(html, /data-kind="space"/);
  assert.match(html, /--fui-key-width:4/);
  // The one tab stop is the first key, and the glyph is not read twice.
  assert.match(html, /data-key-index="0"[^>]*tabindex="0"/);
  assert.match(html, /<span aria-hidden="true" class="fui-keyboard-key-glyph" dir="rtl">ض<\/span>/);
  // The widest row says how wide a key is.
  assert.match(html, /style="--fui-keyboard-columns:5"/);
});

test("a key that is not a character has a glyph and a name of its own, which the provider says and the host can replace", () => {
  const rows = [[{ value: "", kind: "shift" as const }, { value: "", kind: "backspace" as const }, { value: "", kind: "enter" as const, name: "Send" }, { value: "x", kind: "custom" as const, label: "123" }]];
  const names = (html: string) => [...html.matchAll(/<button [^>]*aria-label="([^"]*)"/g)].map((match) => match[1]);
  const html = renderToStaticMarkup(<OnScreenKeyboard label="Keys" rows={rows} />);
  assert.deepEqual(names(html), ["Shift", "Backspace", "Send", "123"]);
  assert.deepEqual([...html.matchAll(/class="lucide lucide-([a-z-]+)/g)].map((match) => match[1]), ["arrow-big-up", "delete", "corner-down-left"]);
  const spanish = renderToStaticMarkup(
    <LabelsProvider labels={{ onScreenKeyboard: { shift: "Mayúsculas", backspace: "Borrar", usage: "" } }}>
      <OnScreenKeyboard label="Teclas" labels={{ backspace: "Retroceso" }} rows={rows} />
    </LabelsProvider>,
  );
  assert.deepEqual(names(spanish), ["Mayúsculas", "Retroceso", "Send", "123"]);
  assert.doesNotMatch(spanish, /aria-describedby|fui-sr-only/, "no line to hear when it is empty");
});

test("a letter is said in its own language, and a name in that of the page", () => {
  const html = renderToStaticMarkup(<OnScreenKeyboard label="Keys" rows={[[{ value: "ض", lang: "ar" }, { value: "،", name: "Arabic comma", lang: "ar" }]]} />);
  const [letter, comma] = [...html.matchAll(/<button [^>]*>/g)].map((match) => match[0]);
  assert.match(letter!, /aria-label="ض" lang="ar"/);
  assert.match(comma!, /aria-label="Arabic comma"/);
  assert.doesNotMatch(comma!, / lang=/);
  assert.equal(html.match(/<span aria-hidden="true" class="fui-keyboard-key-glyph" dir="ltr" lang="ar">/g)?.length, 2);
});

test("a dither canvas is an empty, hidden canvas until it paints", () => {
  const html = renderToStaticMarkup(<DitherCanvas ramp={["background", "#111827"]} paint={() => undefined} />);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-slot="dither-canvas"/);
  assert.match(html, /class="fui-dither-canvas"/);
  assert.doesNotMatch(html, /data-painted|data-failed/);
  assert.doesNotMatch(html, /width=|height=/);
});

// ------------------------------------------------------------------------------------------------------- the styles

test("the stylesheet carries the shell pieces, each once", () => {
  for (const piece of [".fui-dither-canvas[data-failed]", ".fui-sidebar-account-menu", ".fui-sidebar-inset-header", ".fui-editable-text", ".fui-keyboard"])
    assert.equal(styleRules(styles).filter((rule) => rule.at.length === 0 && rule.selectors.includes(piece)).length, 1, piece);
  assert.ok(styles.trimEnd().endsWith("}"), "the sheet is closed");
});

test("the account row has no rules of its own: its height, its plate and its rail are the large row's, and long words are cut", () => {
  assert.ok(!styleRules(styles).some((rule) => rule.selectors.some((selector) => selector.includes(".fui-sidebar-account-trigger"))));
  assert.equal(declared(styles, '.fui-sidebar-menu-button[data-size="lg"]').height, "3rem");
  assert.equal(declared(styles, '.fui-sidebar[data-collapsible="icon"] .fui-sidebar-menu-button[data-size="lg"]').width, "2.5rem");
  for (const words of [".fui-sidebar-account-name", ".fui-sidebar-account-email"]) assert.equal(declared(styles, words)["text-overflow"], "ellipsis", words);
});

test("the inset's header is 56 px and its line with the safe area above it, and hides below the phone width unless asked", () => {
  const header = declared(styles, ".fui-sidebar-inset-header");
  assert.equal(header["min-block-size"], "calc(var(--fui-header-height) + 1px + env(safe-area-inset-top, 0px))");
  assert.equal(header["padding-block-start"], "env(safe-area-inset-top, 0px)");
  assert.equal(header["border-block-end"], "1px solid var(--fui-separator)");
  // The bar does not blur.
  assert.doesNotMatch(JSON.stringify(header), /backdrop-filter/);
  const title = declared(styles, ".fui-sidebar-inset-title");
  assert.equal(title["text-overflow"], "ellipsis");
  assert.equal(title.margin, "0");
  assert.equal(declared(styles, '.fui-sidebar-inset-header[data-visibility="mobile"]', "(min-width: 768px)").display, "none");
  const framed = declared(styles, ".fui-sidebar-inset-framed");
  assert.equal(framed["block-size"], "100dvh");
  assert.equal(framed.overflow, "hidden");
  const content = declared(styles, ".fui-sidebar-inset-content");
  assert.equal(content["overflow-y"], "auto");
  assert.equal(content["overscroll-behavior"], "contain");
});

test("a key of the keyboard is a share of the widest row and as tall as a control, and nothing cuts its letter", () => {
  const key = declared(styles, ".fui-keyboard-key");
  assert.equal(declared(styles, ".fui-keyboard")["container-type"], "inline-size");
  assert.match(key.flex, /^0 1 calc\(\(100cqi \+ .*var\(--fui-keyboard-columns\)/);
  assert.equal(key["min-inline-size"], "0", "a row never grows past the screen");
  // The height of a control is 44 px under a finger by itself.
  assert.equal(key["min-block-size"], "var(--fui-control-height)");
  const glyph = declared(styles, ".fui-keyboard-key-glyph");
  assert.deepEqual([glyph["font-size"], glyph["line-height"]], ["1.25rem", "1.6"]);
  for (const { selectors, declarations } of styleRules(styles))
    if (/\.fui-keyboard/.test(String(selectors))) for (const [property] of declarations) assert.doesNotMatch(property, /^(overflow|clip|contain$)/, String(selectors));
  // Flat: a neutral fill, one step more under a pointer and one more while it is pressed.
  assert.equal(key.background, "var(--fui-fill)");
  assert.equal(declared(styles, ".fui-keyboard-key:not(:disabled):hover", "(hover: hover)").background, "var(--fui-fill-hover)");
  assert.equal(declared(styles, ".fui-keyboard-key:not(:disabled):active").background, "var(--fui-fill-press)");
});

test("the title renamed in place is one of the library's fields, in the title's own type and on its own line", () => {
  assert.equal(declared(styles, ".fui-editable-text").display, "inline-flex");
  assert.equal(declared(styles, ".fui-editable-text-value")["min-inline-size"], "0");
  assert.match(renderToStaticMarkup(<EditableText defaultEditing label="Rename chat" onCommit={() => undefined} value="Night shift" />), /<input class="fui-input fui-editable-text-field"/);
  const field = declared(styles, ".fui-input.fui-editable-text-field");
  assert.equal(field.font, "inherit");
  // What the well takes over the line it gives back, so the line keeps its height.
  assert.equal(field["min-height"], "var(--fui-editable-height)");
  assert.equal(field["margin-block"], "calc((1lh - var(--fui-editable-height)) / 2)");
  assert.equal(declared(styles, ".fui-editable-text-trigger.fui-button")["margin-block"], "calc((1lh - var(--fui-size)) / 2)");
  // iOS zooms into a field under 16 px.
  assert.equal(declared(styles, ".fui-input.fui-editable-text-field", "(max-width: 767px), (pointer: coarse)")["font-size"], "max(1rem, 1em)");
  assert.equal(declared(styles, ".fui-editable-text[data-pending] .fui-editable-text-value").color, "var(--muted-foreground)");
});
