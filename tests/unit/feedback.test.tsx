import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ariaKeyshortcuts,
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  ConfirmDialog,
  FileSize,
  IconButton,
  Kbd,
  KbdGroup,
  RelativeTime,
  StatePanel,
  StatusDot,
  Toolbar,
  ToolbarButton,
  avatarInitials,
  formatAbsoluteTime,
  formatRelativeTime,
  useConfirm,
  useModifierKey,
  type ConfirmFunction,
} from "../../packages/ui/src/index";
import { keyShortcutsValue } from "../../packages/ui/src/shortcut";
import { ShortcutKeys } from "../../packages/ui/src/shortcut-keys";
import * as ui from "../../packages/ui/src/index";
import { isApplePlatform } from "../../packages/ui/src/use-modifier-key";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();

test("state panel keeps its default markup and gains size, variant and fill hooks", () => {
  const base = renderToStaticMarkup(<StatePanel state="empty" title="Nothing here" />);
  assert.match(base, /class="fui-state-panel"/);
  assert.match(base, /data-state="empty" data-align="start"/);
  assert.doesNotMatch(base, /data-size|data-variant|data-fill/);
  assert.match(base, /role="status"/);

  const compact = renderToStaticMarkup(
    <StatePanel state="error" title="Failed" size="sm" variant="inline" fill align="center" id="folders-error" className="host" />,
  );
  assert.match(compact, /data-size="sm"/);
  assert.match(compact, /data-variant="inline"/);
  assert.match(compact, /data-fill="true"/);
  assert.match(compact, /role="alert"/);
  assert.match(compact, /id="folders-error"/);
  assert.match(compact, /class="fui-state-panel host"/);
  // A host can still make a panel a labelled region.
  assert.match(renderToStaticMarkup(<StatePanel state="stale" title="Old" role="region" aria-label="Folders" />), /role="region"[^>]*aria-label="Folders"/);
});

test("a state panel is one neutral plate in every state: the icon carries the colour, inline has no surface, fill takes the region", () => {
  const panel = (hooks: string) => declared(styles, `.fui-state-panel${hooks}`);
  assert.equal(panel("").background, "var(--card)");
  for (const rule of styleRules(styles)) {
    if (!/^\.fui-state-panel.*data-state/.test(String(rule.selectors))) continue;
    assert.deepEqual(rule.declarations.map(([property]) => property), ["color"], String(rule.selectors));
  }
  assert.equal(panel('[data-state="error"] > .fui-state-icon').color, "var(--fui-danger-ink)");
  assert.deepEqual(panel('[data-variant="inline"]'), { background: "transparent" });
  // Its words start where those of a card do, at either size.
  assert.equal(panel("").padding, declared(styles, ".fui-card").padding);
  assert.deepEqual(panel('[data-size="sm"]'), { padding: "var(--fui-space-4) var(--fui-space-5)" });
  assert.equal(panel("[data-fill]")["min-block-size"], "100%");
  // Where a surface is nothing, the panel keeps an edge; inline has none to keep.
  assert.equal(declared(styles, '.fui-state-panel:not([data-variant="inline"])', "(forced-colors: active)").border, "1px solid CanvasText");
});

test("every state draws one icon in one place, and a host's own takes it", () => {
  const icon = (html: string) => html.match(/<span aria-hidden="true" class="fui-state-icon">(.*?)<\/span><div class="fui-state-body">/)?.[1] ?? "";
  for (const state of ["empty", "error", "stale", "offline", "success"] as const) assert.match(icon(renderToStaticMarkup(<StatePanel state={state} title="A" />)), /^<svg [^>]*aria-hidden="true"/, state);
  assert.match(icon(renderToStaticMarkup(<StatePanel state="loading" title="A" />)), /^<span data-slot="spinner" class="fui-spinner" aria-hidden="true">/);
  assert.equal(icon(renderToStaticMarkup(<StatePanel icon={<i />} state="empty" title="A" />)), "<i></i>");
  // What failed and what went well have one glyph each, here and in a notice.
  for (const [state, tone] of [["error", "danger"], ["success", "success"]] as const) {
    const drawn = (html: string) => html.match(/<path[^>]*>|<circle[^>]*>/g)?.join("");
    assert.equal(drawn(icon(renderToStaticMarkup(<StatePanel state={state} title="A" />))), drawn(renderToStaticMarkup(<Alert tone={tone}>A</Alert>)), state);
  }
});

test("confirm dialog closed renders nothing and its description is optional", () => {
  assert.equal(renderToStaticMarkup(<ConfirmDialog open={false} onOpenChange={() => undefined} title="Delete?" confirmLabel="Delete" onConfirm={() => undefined} />), "");
});

test("useConfirm without a provider is window.confirm, and answers false where there is no window", async () => {
  let ask: ConfirmFunction | undefined;
  function Probe() {
    ask = useConfirm();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  const first = ask;
  assert.ok(first);
  assert.equal(await first({ title: "Delete draft?" }), false);
  renderToStaticMarkup(<Probe />);
  assert.equal(ask, first, "the fallback keeps its identity");
  const seen: string[] = [];
  const target = globalThis as unknown as { window?: unknown };
  target.window = {
    confirm: (text: string) => {
      seen.push(text);
      return true;
    },
  };
  try {
    assert.equal(await first({ title: "Delete draft?", description: "It cannot be undone." }), true);
    assert.equal(await first({ title: <b>Rich</b>, fallbackText: "Plain words" }), true);
    assert.equal(await first({ title: <b>Rich</b> }), true);
    // It has no dialog to say a failure in, so the promise says it.
    await assert.rejects(first({ title: <b>Rich</b>, onConfirm: async () => ({ ok: false, error: "The link was already revoked." }) }), /already revoked/);
  } finally {
    delete target.window;
  }
  assert.deepEqual(seen, ["Delete draft?\n\nIt cannot be undone.", "Plain words", "Continue?", "Continue?"]);
});

test("relative time in deterministic mode prints the same text and title on any machine", () => {
  const date = "2026-09-29T23:41:00Z";
  const html = renderToStaticMarkup(
    <RelativeTime date={date} locale="en" timeZone="Europe/Madrid" absoluteFormat={{ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }} />,
  );
  // 23:41 UTC is 01:41 the next day in Madrid, whatever zone this machine is in.
  assert.match(html, />Sep\w* 30, 1:41 AM<\/time>/);
  assert.match(html, /datetime="2026-09-29T23:41:00.000Z"/i);
  assert.match(html, /title="Wednesday, September 30, 2026 at 1:41:00 AM (GMT\+2|CEST)"/);
  assert.match(html, /data-mode="fixed"/);

  // A fixed clock makes the relative text exact too.
  const fixed = renderToStaticMarkup(<RelativeTime date={date} now={Date.parse("2026-09-30T00:41:00Z")} />);
  assert.match(fixed, />1 hour ago<\/time>/);
  assert.match(fixed, /data-mode="fixed"/);
  const live = renderToStaticMarkup(<RelativeTime date={date} />);
  assert.match(live, /data-mode="live"/);
});

test("absolute time formats: options, a per-date function that reads the clock, and invalid dates", () => {
  const now = Date.parse("2026-09-29T12:00:00Z");
  const sameYear = "2026-03-02T10:15:00Z";
  const older = "2024-03-02T10:15:00Z";
  const format = (date: Date, at: number): Intl.DateTimeFormatOptions => ({
    day: "numeric",
    month: "short",
    ...(date.getUTCFullYear() === new Date(at).getUTCFullYear() ? {} : { year: "numeric" }),
  });
  assert.equal(formatAbsoluteTime(sameYear, "en", format, { now, timeZone: "UTC" }), "Mar 2");
  assert.equal(formatAbsoluteTime(older, "en", format, { now, timeZone: "UTC" }), "Mar 2, 2024");
  assert.equal(formatAbsoluteTime("nope", "en", format), "");
  assert.equal(formatAbsoluteTime(sameYear, "en", { month: "long", timeZone: "Asia/Tokyo" }, { timeZone: "UTC" }), "March");
  assert.equal(formatRelativeTime("2026-01-01T00:00:00Z", now, "en", { timeZone: "UTC" }), "Jan 1, 2026");
});

test("kbd: mod prints the server default and a sequence puts a translatable word between the keys", () => {
  assert.match(renderToStaticMarkup(<Kbd mod />), /^<kbd class="fui-kbd">Ctrl<\/kbd>$/);
  assert.match(renderToStaticMarkup(<Kbd>K</Kbd>), /^<kbd class="fui-kbd">K<\/kbd>$/);
  let key = "";
  function Probe() {
    key = useModifierKey();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  assert.equal(key, "Ctrl");

  const plain = renderToStaticMarkup(<KbdGroup><Kbd>Ctrl</Kbd><Kbd>K</Kbd></KbdGroup>);
  assert.doesNotMatch(plain, /data-sequence|fui-kbd-separator/);
  const sequence = renderToStaticMarkup(<KbdGroup sequence><Kbd>g</Kbd><Kbd>i</Kbd></KbdGroup>);
  assert.match(sequence, /data-sequence="true"/);
  assert.match(sequence, /<kbd class="fui-kbd">g<\/kbd><span class="fui-kbd-separator">then<\/span><kbd class="fui-kbd">i<\/kbd>/);
  // The page's fill and its muted ink cannot be read on another fill: the letters are a softer tint of the label's ink, and the cap keeps them readable.
  const colour = '.fui-button:is([data-variant="accent"], [data-variant="destructive"], .fui-button-accent, .fui-button-destructive):not(:disabled, [data-disabled])';
  for (const part of [".fui-kbd", ".fui-kbd-separator"]) assert.equal(declared(styles, `.fui-button ${part}`).color, "color-mix(in oklab, currentColor 75%, transparent)");
  assert.equal(declared(styles, ".fui-button .fui-kbd").background, "color-mix(in oklab, currentColor 17%, transparent)");
  const whole = '.fui-button:is([data-variant="accent"], [data-variant="destructive"], .fui-button-accent, .fui-button-destructive, .fui-command-trigger)';
  for (const part of [".fui-kbd", ".fui-kbd-separator"]) assert.equal(declared(styles, `${whole} ${part}`).color, "inherit");
  assert.equal(declared(styles, `${colour} .fui-kbd`).background, "color-mix(in oklab, var(--fui-shade) 16%, transparent)");
  const translated = renderToStaticMarkup(<KbdGroup sequence separator="luego"><Kbd>g</Kbd><Kbd>i</Kbd><Kbd>x</Kbd></KbdGroup>);
  assert.equal((translated.match(/luego/g) ?? []).length, 2);
});

test("a notice: the tone is its glyph and how it is announced, and the names it had before still work", () => {
  const plain = renderToStaticMarkup(
    <Alert>
      <AlertTitle>Title</AlertTitle>
      <AlertDescription>Body</AlertDescription>
    </Alert>,
  );
  assert.equal(
    plain,
    '<div role="status" data-slot="alert" data-variant="default" class="fui-alert"><div class="fui-alert-body"><div class="fui-alert-title">Title</div><div class="fui-description fui-alert-description">Body</div></div></div>',
  );
  const tones = [
    ["neutral", "default", "status"],
    ["info", "info", "status"],
    ["success", "success", "status"],
    ["warning", "warning", "status"],
    ["danger", "destructive", "alert"],
  ] as const;
  const glyphs = tones.map(([tone, variant, role]) => {
    const html = renderToStaticMarkup(<Alert tone={tone}>Body</Alert>);
    assert.ok(html.startsWith(`<div role="${role}" data-slot="alert" data-variant="${variant}" data-tone="${tone}" class="fui-alert">`), html);
    // With the old name there is no data-tone: what a host writes there is its own.
    assert.equal(renderToStaticMarkup(<Alert variant={variant}>Body</Alert>), html.replace(` data-tone="${tone}"`, ""));
    return /<svg.*<\/svg>(?=Body)/.exec(html)?.[0];
  });
  assert.equal(glyphs[0], undefined);
  assert.equal(new Set(glyphs).size, tones.length, "each tone has a glyph of its own");
  assert.match(renderToStaticMarkup(<Alert tone="info" variant="destructive">Body</Alert>), /role="status".*data-variant="info"/);
  assert.match(renderToStaticMarkup(<Alert role="status" tone="danger">Body</Alert>), /role="status"/);
});

test("a notice is neutral: one plate for every tone, and an ink that only its glyph wears", () => {
  const setting = (property: string, value?: string) =>
    styleRules(styles).flatMap((rule) => (rule.declarations.some(([name, set]) => name === property && (value ?? set) === set) ? rule.selectors : []));
  assert.deepEqual(setting("background").filter((selector) => /\.fui-alert(?![\w-])/.test(selector)), [".fui-alert"]);
  assert.equal(declared(styles, ".fui-alert").background, "var(--fui-fill)");
  assert.deepEqual(setting("color", "var(--fui-notice-ink)"), [".fui-alert-body > svg", ".fui-toast-glyph > svg"]);
  for (const [variant, type, ink] of [["info", "info", "info"], ["success", "success", "success"], ["warning", "warning", "warning"], ["destructive", "error", "danger"]]) {
    for (const notice of [`.fui-alert[data-variant="${variant}"]`, `.fui-toast[data-type="${type}"]`]) {
      assert.deepEqual(declared(styles, notice), { "--fui-notice-ink": `var(--fui-${ink}-ink)` }, notice);
    }
  }
  const toned = styleRules(styles).flatMap(({ selectors }) => selectors).filter((selector) => /\.fui-(alert|toast)\[data-(variant|type)/.test(selector));
  assert.equal(toned.length, 8, `nothing else of a notice changes with its tone: ${toned.join(", ")}`);
  // An icon of the host's takes the place of the tone's.
  assert.equal(declared(styles, ".fui-alert-body > .fui-tone-glyph:has(~ svg)").display, "none");
});

test("a notice asks again with its own key, in the words of the host", () => {
  const html = renderToStaticMarkup(<Alert onRetry={() => undefined} tone="warning">Body</Alert>);
  assert.match(html, /Body<div class="fui-actions fui-alert-action"><button[^>]* data-variant="outline" data-size="sm" class="fui-button">Try again<\/button><\/div><\/div><\/div>$/);
  assert.match(renderToStaticMarkup(<Alert labels={{ retry: "Intentar de nuevo" }} onRetry={() => undefined}>Body</Alert>), />Intentar de nuevo</);
  assert.match(renderToStaticMarkup(<Alert labels={{ retrying: "Intentando" }} onRetry={() => undefined} retrying>Body</Alert>), /aria-busy="true"[^>]*>.*Intentando<\/button>/);
  // Asking again cannot help with everything, and then there is nothing to press.
  assert.doesNotMatch(renderToStaticMarkup(<Alert tone="danger">Body</Alert>), /fui-alert-action/);
});

test("an inline notice answers to its own width, and one that arrives late stops clear of the bars", () => {
  const inline = renderToStaticMarkup(<Alert layout="inline">Body</Alert>);
  assert.match(inline, /data-layout="inline"/);
  assert.doesNotMatch(renderToStaticMarkup(<Alert layout="stacked">Body</Alert>), /data-layout/);
  assert.equal(declared(styles, '.fui-alert[data-layout="inline"]').container, "fui-alert / inline-size");
  // A container answers with the room inside its padding: 46rem and 1rem at each end are the 48rem the documents say.
  assert.equal(declared(styles, ".fui-alert").padding, "var(--fui-space-3) var(--fui-space-4)");
  assert.equal(declared(styles, ".fui-alert-body", "@container fui-alert (min-width: 46rem)").display, "flex");
  const late = declared(styles, ".fui-alert[data-reveal]");
  assert.equal(late["scroll-margin-block-start"], "calc(var(--fui-header-height, 0px) + var(--fui-space-3))");
  assert.equal(late["scroll-margin-block-end"], "calc(var(--fui-action-bar-size, 0px) + var(--fui-keyboard-inset, 0px) + var(--fui-space-3))");
});

test("badge: data colour hooks, truncation and a hollow dot", () => {
  const plain = renderToStaticMarkup(<Badge>Draft</Badge>);
  assert.match(plain, /^<span data-slot="badge" class="fui-badge" data-tone="neutral" data-variant="soft">Draft<\/span>$/);

  const tag = renderToStaticMarkup(<Badge dot dotColor="var(--label-tone)" style={{ color: "red" }}>Work</Badge>);
  assert.match(tag, /style="--fui-badge-dot:var\(--label-tone\);color:red"/);
  assert.match(tag, /<span aria-hidden="true" class="fui-status-dot"><\/span>/);
  assert.match(renderToStaticMarkup(<Badge dot="hollow">Archived</Badge>), /class="fui-status-dot" data-hollow="true"/);

  const cut = renderToStaticMarkup(<Badge truncate>A very long label</Badge>);
  assert.match(cut, /data-truncate="true"/);
  assert.match(cut, /title="A very long label"/);
  assert.match(cut, /<span class="fui-badge-text">A very long label<\/span>/);
  assert.match(renderToStaticMarkup(<Badge truncate title="Full">Short</Badge>), /title="Full"/);
  assert.doesNotMatch(renderToStaticMarkup(<Badge>Untouched</Badge>), /title=/);
});

test("a badge: sizes, a count shape for a number on its own, a live dot, and a tag that is a link or a button", () => {
  assert.match(renderToStaticMarkup(<Badge size="sm">Team</Badge>), /data-size="sm"/);
  assert.match(renderToStaticMarkup(<Badge size="lg">Beta</Badge>), /data-size="lg"/);
  assert.doesNotMatch(renderToStaticMarkup(<Badge size="default">Team</Badge>), /data-size/);
  for (const count of [3, "12", "99+", "1,204", "+3"]) assert.match(renderToStaticMarkup(<Badge>{count}</Badge>), /data-count="true"/, String(count));
  for (const text of ["v0.11.0", "3 h old", "Team", "12 rows"]) assert.doesNotMatch(renderToStaticMarkup(<Badge>{text}</Badge>), /data-count/, text);
  // A state whose word is a number stands without a plate, so it starts where the text around it does.
  assert.doesNotMatch(renderToStaticMarkup(<Badge dot tone="success">200</Badge>), /data-count/);
  assert.match(renderToStaticMarkup(<Badge dot pulse tone="info">Syncing</Badge>), /<span aria-hidden="true" class="fui-status-dot" data-pulse="true"><\/span>Syncing/);
  assert.doesNotMatch(renderToStaticMarkup(<Badge pulse>No dot</Badge>), /fui-status-dot/);
  const link = renderToStaticMarkup(<Badge render={<a href="/labels/travel" />} dot className="host">Travel</Badge>);
  assert.match(link, /^<a href="\/labels\/travel" data-slot="badge" class="fui-badge host" data-tone="neutral" data-variant="soft">/);
  const button = renderToStaticMarkup(<Badge render={<button type="button" aria-pressed="true" />}>Receipts</Badge>);
  assert.match(button, /^<button type="button" aria-pressed="true" data-slot="badge" class="fui-badge"/);
  // The words carry the tag's type in a span of their own, out of reach of a host's button reset.
  assert.match(link, /<span aria-hidden="true" class="fui-status-dot"><\/span><span class="fui-badge-label">Travel<\/span><\/a>$/);
  const words = declared(styles, ".fui-badge-label");
  assert.equal(words["font-size"], "var(--fui-badge-text)");
  assert.equal(words["font-weight"], "var(--fui-weight-medium)");
  assert.equal(words["line-height"], "var(--fui-badge-size)");
});

test("a soft tag with a dot is a state without a plate; an outline, a solid tag, a link and a button keep theirs", () => {
  const bare = (element: React.ReactElement) => /data-bare="true"/.test(renderToStaticMarkup(element));
  assert.equal(bare(<Badge dot tone="success">Synced</Badge>), true);
  assert.equal(bare(<Badge dot="hollow" truncate>Paused</Badge>), true);
  assert.equal(bare(<Badge tone="success">Synced</Badge>), false);
  assert.equal(bare(<Badge dot variant="outline">Synced</Badge>), false);
  assert.equal(bare(<Badge dot variant="solid">Synced</Badge>), false);
  assert.equal(bare(<Badge dot render={<a href="#labels" />}>Synced</Badge>), false);
  const { background, "padding-inline": padding } = declared(styles, ".fui-badge[data-bare]");
  assert.deepEqual([background, padding], ["transparent", "0"]);
  // It is still a tag for whoever looks for one, and its mark is StatusDot's.
  assert.match(renderToStaticMarkup(<Badge dot tone="success">Synced</Badge>), /^<span data-slot="badge" class="fui-badge"[^>]*><span aria-hidden="true" class="fui-status-dot"><\/span>Synced<\/span>$/);
});

test("a status is a mark and its word: hollow, live, small in the ink of its tone, or in a colour that is data", () => {
  const html = renderToStaticMarkup(<StatusDot hollow label="Paused" size="sm" tone="warning" />);
  assert.match(html, /^<span data-slot="status" data-tone="warning" data-size="sm" class="fui-status"><span aria-hidden="true" class="fui-status-dot" data-hollow="true"><\/span><span class="fui-status-label">Paused<\/span><\/span>$/);
  assert.doesNotMatch(renderToStaticMarkup(<StatusDot label="Online" size="default" />), /data-size|data-hollow|data-pulse/);
  const small = declared(styles, '.fui-status[data-size="sm"]');
  assert.deepEqual([small["font-size"], small.color], ["0.6875rem", "var(--fui-status-ink)"]);
  assert.equal(declared(styles, '.fui-status[data-tone="warning"]')["--fui-status-ink"], "var(--fui-warning-ink)");
  assert.equal(declared(styles, ".fui-status-dot").background, "var(--fui-status-color)");
  assert.match(renderToStaticMarkup(<StatusDot label="Travel" style={{ "--fui-status-color": "teal" } as React.CSSProperties} />), /style="--fui-status-color:teal"/);
  // Its words are its baseline, and the mark is centred on their first line.
  assert.equal(declared(styles, ".fui-status")["align-items"], "baseline");
  assert.equal(declared(styles, ".fui-status > .fui-status-dot")["align-self"], "flex-start");
});

test("badge styles: a 12 px icon, sizes, the count shape, a dot that breathes only where motion is welcome", () => {
  for (const icon of [".fui-badge.fui-badge > svg", ".fui-badge .fui-badge-label > svg"]) for (const side of ["width", "height"]) assert.equal(declared(styles, icon)[side], "0.75rem", icon);
  assert.equal(declared(styles, ".fui-badge")["min-height"], "var(--fui-badge-size)");
  assert.equal(declared(styles, '.fui-badge:is([data-size="sm"], .fui-badge-size-sm)')["--fui-badge-size"], "1.125rem");
  assert.equal(declared(styles, '.fui-badge:is([data-size="lg"], .fui-badge-size-lg)')["--fui-badge-size"], "1.5rem");
  const count = declared(styles, ".fui-badge[data-count]");
  assert.equal(count["justify-content"], "center");
  assert.equal(count["min-inline-size"], "1.25rem");
  // What happens now breathes, in a status and in a tag alike, and sends out no rings.
  const live = ".fui-status-dot[data-pulse]";
  assert.equal(declared(styles, live, "(prefers-reduced-motion: no-preference)").animation, "fui-live var(--fui-duration-loop) ease-in-out infinite");
  assert.deepEqual(declared(styles, live), {});
  // In a view that loads there is one pulse, the view's: what moves by itself holds still inside it.
  const inside = '[data-fui-loading] > .fui-loading-content > * *:not(:where([data-skeleton="keep"], [data-skeleton="keep"] *))';
  for (const part of ["", "::before", "::after"]) assert.equal(declared(styles, inside + part).animation, "none !important", part);
  // A tag that takes the pointer deepens under it only on a fine pointer.
  const hover = '.fui-badge:is(a, button):not([data-variant="solid"], .fui-badge-solid):hover';
  assert.equal(declared(styles, hover, "(hover: hover) and (pointer: fine)").background, "color-mix(in oklab, var(--fui-badge-solid) var(--fui-tint-edge), var(--card))");
  assert.deepEqual(declared(styles, hover), {});
});

test("the mark of a tag follows --fui-badge-solid on every tone, so a neutral data tag colours it; on a solid tag it takes the text's ink", () => {
  assert.equal(declared(styles, ".fui-badge > .fui-status-dot")["--fui-status-color"], "var(--fui-badge-dot, var(--fui-badge-solid))");
  assert.equal(declared(styles, '.fui-badge:is([data-variant="solid"], .fui-badge-solid) > .fui-status-dot')["--fui-status-color"], "var(--fui-badge-dot, currentColor)");
  assert.equal(declared(styles, ".fui-badge[data-truncate]")["max-inline-size"], "var(--fui-badge-max, 100%)");
});

test("text helpers: sizes as people read them, initials by grapheme, and a size that never throws while rendering", () => {
  assert.match(renderToStaticMarkup(<FileSize bytes={2048} />), /<span data-slot="file-size" class="fui-file-size" title="2,048 bytes">2 kB<\/span>/);
  assert.equal(renderToStaticMarkup(<FileSize bytes={undefined} />), "");
  assert.equal(renderToStaticMarkup(<FileSize bytes={-5} />), "");
  assert.match(renderToStaticMarkup(<FileSize bytes={Number.NaN} fallback="unknown" />), />unknown<\/span>/);

  assert.equal(avatarInitials("Ana Lopez Ruiz"), "AR");
  assert.equal(avatarInitials("ana@example.com"), "A");
  assert.equal(avatarInitials("  "), "?");
  assert.equal(avatarInitials("", "-"), "-");
  assert.equal(avatarInitials("élan vital"), "ÉV");
  assert.equal(avatarInitials("🙂 Smile"), "🙂S");
  assert.equal(avatarInitials("istanbul", "?", "tr"), "İ");
});

/** How far a target reaches past each of two edges: half of what the element lacks to the control height. */
const reach = "min(0px, calc((100% - var(--fui-control-height-lg)) / 2))";

test("data-hit grows the target to the control height with a pseudo-element, never the layout", () => {
  assert.deepEqual(declared(styles, '[data-hit="44"]'), { position: "relative", "z-index": "1" });
  assert.equal(declared(styles, '[data-hit="44"]::before')["inset-block"], reach);
});

test("data-hit has two more shapes: block-wise only (y) and block-wise plus past the end edge only (end), same stacking as 44", () => {
  for (const [hit, inline] of [["y", "0"], ["end", "0 min(0px, calc(100% - var(--fui-control-height-lg)))"]]) {
    assert.deepEqual(declared(styles, `[data-hit="${hit}"]`), { position: "relative", "z-index": "1" }, hit);
    assert.deepEqual(declared(styles, `[data-hit="${hit}"]::before`), { content: '""', position: "absolute", "inset-block": reach, "inset-inline": inline }, hit);
  }
  // "44" is untouched: the same four-sided reach it always had.
  assert.equal(declared(styles, '[data-hit="44"]::before')["inset-inline"], reach);
});

test("a shortcut can be a sequence: no aria-keyshortcuts (it cannot express steps), together keys still do", () => {
  assert.equal(keyShortcutsValue({ keys: ["g", "i"], sequence: true }), undefined);
  assert.equal(keyShortcutsValue({ keys: ["Ctrl", "K"] }), "Control+K");
  assert.equal(keyShortcutsValue(["Ctrl", "K"]), "Control+K");
  assert.equal(keyShortcutsValue([]), undefined);
  // The main modifier is both chords, and a cap, a hotkey and a launcher say one key with one word.
  assert.equal(keyShortcutsValue(["mod", "⇧", "p"]), "Control+Shift+P Meta+Shift+P");
  assert.equal(keyShortcutsValue(["mod", "⇧", "p"]), ariaKeyshortcuts("mod+shift+p"));
  // The caps, in a tooltip as in a launcher: "mod" is the key of this device, and a sequence says its order.
  assert.equal(
    renderToStaticMarkup(<ShortcutKeys shortcut={["mod", "K"]} />),
    '<kbd class="fui-kbd-group"><kbd class="fui-kbd">Ctrl</kbd><kbd class="fui-kbd">K</kbd></kbd>',
  );
  assert.match(renderToStaticMarkup(<ShortcutKeys shortcut={{ keys: ["g", "i"], sequence: true }} />), /g<\/kbd><span class="fui-kbd-separator">then<\/span><kbd/);
  for (const none of [undefined, []]) assert.equal(renderToStaticMarkup(<ShortcutKeys shortcut={none} />), "");
  const together = renderToStaticMarkup(<IconButton label="Search" tooltip={false} shortcut={["Ctrl", "K"]}><svg /></IconButton>);
  assert.match(together, /aria-keyshortcuts="Control\+K"/);
  const sequence = renderToStaticMarkup(<IconButton label="Go to inbox" tooltip={false} shortcut={{ keys: ["g", "i"], sequence: true }}><svg /></IconButton>);
  assert.doesNotMatch(sequence, /aria-keyshortcuts/);
  const bar = renderToStaticMarkup(
    <Toolbar aria-label="Actions"><ToolbarButton label="Inbox" shortcut={{ keys: ["g", "i"], sequence: true }}><svg /></ToolbarButton></Toolbar>,
  );
  assert.doesNotMatch(bar, /aria-keyshortcuts/);
});

test("the modifier key is the Apple one for every string an Apple browser reports, «macOS» of Chromium included", () => {
  // `navigator.platform` (Safari, Firefox) and `userAgentData.platform` (Chromium) spell the same thing differently.
  for (const platform of ["MacIntel", "MacPPC", "macOS", "iPhone", "iPad", "iPod touch"]) assert.equal(isApplePlatform(platform), true, platform);
  for (const platform of ["", "Win32", "Windows", "Linux x86_64", "Linux armv8l", "Android", "Chrome OS", "Unknown"]) assert.equal(isApplePlatform(platform), false, platform);
  // The helper is for the hook and its test: a new public export would need a story and a visual reference.
  assert.equal("isApplePlatform" in ui, false);
  assert.equal(typeof ui.useModifierKey, "function");
});

test("the transparent block borders of a touch navigation row are Canvas in forced colors, not a line above and below every row", () => {
  const forced = (part: string) => declared(styles, `.fui-sidebar-menu-button${part}`, "(forced-colors: active)");
  assert.equal(forced('[data-size="touch"]')["border-block-color"], "Canvas");
  // The mark that shows is the current row's own.
  assert.equal(forced("[data-active]::before").background, "Highlight");
});
