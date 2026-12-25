import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { declared, styleRules, uiStyles } from "./read-styles";

// Everything that floats reads one set of tokens, so a host restyles its overlays by setting four custom properties instead of
// overriding every popup class and the toaster. This file holds the list of surfaces; tests/visual/surfaces.spec.ts sets the
// tokens in Chromium and reads each surface back.
const source = (path: string) => readFileSync(new URL(`../../packages/ui/src/${path}`, import.meta.url), "utf8");
const styles = uiStyles();
const tokens = source("tokens.css");

const OVERLAY = {
  surface: "var(--fui-overlay-surface)",
  border: "var(--fui-overlay-border)",
  shadow: "var(--fui-overlay-shadow)",
  filter: "var(--fui-overlay-filter)",
};

type Surface = { name: string; selector: string; surface: string; border: string; shadow: string; filter: string };

const SURFACES: Surface[] = [
  { name: "menu, context menu, and the lists of Select, Combobox and MultiSelect", selector: ".fui-menu", ...OVERLAY },
  { name: "popover, hover card and date picker", selector: ".fui-popover", ...OVERLAY },
  { name: "navigation menu", selector: ".fui-nav-menu-popup", ...OVERLAY },
  { name: "chart tip", selector: ".fui-chart-tip", ...OVERLAY, shadow: "var(--fui-chart-tip-shadow, var(--fui-shadow-md))" },
  {
    name: "dialog, alert dialog, sheet and command dialog",
    selector: ".fui-dialog",
    surface: "var(--fui-dialog-surface, var(--fui-overlay-surface))",
    border: "var(--fui-dialog-border, var(--fui-overlay-border))",
    shadow: "var(--fui-dialog-shadow, var(--fui-shadow-lg))",
    filter: "var(--fui-dialog-filter, var(--fui-overlay-filter))",
  },
  {
    name: "toast",
    selector: '.fui-toaster[data-sonner-toaster] [data-sonner-toast][data-styled="true"]',
    surface: "var(--fui-toast-surface, var(--fui-overlay-surface))",
    border: "var(--fui-toast-border, var(--fui-overlay-border))",
    shadow: "var(--fui-toast-shadow, var(--fui-overlay-shadow))",
    filter: "var(--fui-toast-filter, var(--fui-overlay-filter))",
  },
];

for (const surface of SURFACES) {
  test(`${surface.name}: surface, edge, shadow and backdrop-filter come from the overlay tokens`, () => {
    const drawn = declared(styles, surface.selector);
    assert.equal(drawn.background, surface.surface);
    assert.equal(drawn.border ?? `1px solid ${drawn["border-color"]}`, `1px solid ${surface.border}`);
    assert.equal(drawn["box-shadow"], surface.shadow);
    assert.equal(drawn["backdrop-filter"], surface.filter);
  });
}

test("the overlay tokens start from the theme, on every scope that can hold one", () => {
  for (const scope of [":root", ".light", ".dark", "[data-theme]"]) {
    const scoped = declared(tokens, scope);
    assert.equal(scoped["--fui-overlay-surface"], "var(--popover)", scope);
    assert.equal(scoped["--fui-overlay-border"], "var(--border)", scope);
    assert.equal(scoped["--fui-overlay-shadow"], "var(--fui-shadow-md)", scope);
    assert.equal(scoped["--fui-overlay-filter"], "none", scope);
  }
  // The dialog, toast and chart-tip tokens are never declared: each use falls back, so one declaration by a host reaches them.
  const declaredTokens = styleRules(tokens).flatMap((rule) => rule.declarations.map(([property]) => property));
  assert.deepEqual(declaredTokens.filter((name) => /^--fui-(?:dialog|toast)-(?:surface|border|shadow|filter)$|^--fui-chart-tip-shadow$/.test(name)), []);
});

test("no rule paints a surface with --popover directly", () => {
  const uses = styleRules(styles).flatMap((rule) =>
    rule.declarations.filter(([, value]) => value.includes("var(--popover)")).map(([property]) => `${rule.selectors.join(", ")} ${property}`),
  );
  // A native select's option list is drawn by the browser.
  assert.deepEqual(uses, [".fui-native-select option background"]);
});

test("the popups that share a class still do", () => {
  for (const [file, name] of [
    ["menu.tsx", "fui-menu"],
    ["context-menu.tsx", "fui-menu"],
    ["select.tsx", "fui-menu"],
    ["combobox.tsx", "fui-menu"],
    ["multi-select.tsx", "fui-menu fui-multi-select-popup"],
    ["popover.tsx", "fui-popover"],
    ["hover-card.tsx", '"fui-popover", "fui-hover-card"'],
    ["navigation-menu.tsx", "fui-nav-menu-popup"],
    ["chart.tsx", "fui-chart-tip"],
    ["dialog.tsx", '"fui-dialog"'],
    ["command.tsx", "fui-command-dialog"],
  ] as const)
    assert.ok(source(file).includes(name), `${file} draws ${name}`);
  for (const file of ["status-popover.tsx", "calendar.tsx", "nav-switcher.tsx"]) assert.match(source(file), /<PopoverContent/, file);
});

test("the command palette is the overlay surface on its own and lays no second one inside a dialog or a popover", () => {
  assert.equal(declared(styles, ".fui-command").background, "var(--fui-overlay-surface)");
  assert.equal(declared(styles, ":is(.fui-dialog, .fui-popover) .fui-command").background, "transparent");
  assert.equal(declared(styles, ".fui-dialog.fui-command-dialog")["box-shadow"], "var(--fui-dialog-shadow, var(--fui-shadow-overlay))");
});

test("a dialog's fixed footer is see-through, and takes the dialog's surface only where it sticks over the scroller", () => {
  const footer = ".fui-dialog:has(> .fui-dialog-body) > .fui-dialog-footer";
  assert.equal(declared(styles, footer).background, undefined);
  const sticky = declared(styles, footer, "(max-height: 30rem)");
  assert.equal(sticky.position, "sticky");
  assert.equal(sticky.background, "var(--fui-dialog-surface, var(--fui-overlay-surface))");
  assert.equal(sticky["backdrop-filter"], "var(--fui-dialog-filter, var(--fui-overlay-filter))");
});
