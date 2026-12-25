# QA checklist

Run this before saying that UI work is done. Report each item as checked, not applicable, or not tested and why. "Looks fine" is not a result: a picture, a test run or a measured value is.

## 1. The page

- [ ] The first useful object and the next action are easy to find, on a phone too. With another title it would not pass for another product's page.
- [ ] It fills the viewport with the shared gutters. Only prose, a form or a sign-in card has a measure.
- [ ] Every piece comes from `@fabrials/ui` or `@fabrials/ai-ui` (or the registry). No control written again, no edited `vendor/` copy.
- [ ] Tokens only. The scan at the end of `style-rules.md` was run on the changed files and every hit was looked at.
- [ ] One sign per state, one light per answer, nothing that moves at rest.
- [ ] Every collection and panel you touched has its loading, empty, error, stale and long-content cases.
- [ ] Words are in sentence case; an error says what happened and what to do; a count goes through `plural`.
- [ ] Nothing reads the clock, `localStorage`, `matchMedia` or the browser's language while rendering.
- [ ] Data in stories, previews, pictures and tests is synthetic.

## 2. Look, in an isolated browser

Never resize or emulate a viewport in the owner's desktop browser: it shrinks the page they are using. That browser also runs Dark Reader, so its colours are not ours.

Use the repository's visual suite (`bun run test:visual:container`, a spec path for one), or a headless run in the pinned container against a local server. Save as `shots/shoot.cjs`:

```js
const { chromium } = require("/pw/node_modules/playwright-core");
const url = process.env.URL ?? "http://127.0.0.1:3210/";
(async () => {
  const browser = await chromium.launch();
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900], [2560, 1315]])
    for (const colorScheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "networkidle" });
      await page.screenshot({ path: `/out/${width}-${colorScheme}.png`, fullPage: true });
      console.log(width, colorScheme, "no sideways scroll:", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await context.close();
    }
  await browser.close();
})();
```

```sh
docker run --rm --network host -e URL=http://127.0.0.1:3210/ \
  -v "$PWD/shots:/out" \
  -v "<design-system repo>/node_modules/.bun/playwright-core@1.66.1:/pw:ro" \
  mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199 \
  node /out/shoot.cjs
```

`colorScheme` only switches an app that follows the system; for one that stores the choice, set the `dark` class on the root first. Then open the pictures and look at them.

- [ ] Light and dark, both designed.
- [ ] 390 x 844: one column, 16 px gutter, 44 px targets, nothing clipped, no sideways scroll except inside a labelled table.
- [ ] 768 and 1440 px: the layout changes where `layout.md` says.
- [ ] 2560 x 1315 (the owner's screen): the page uses the width, with no empty wings, and prose keeps its measure.
- [ ] 200 % text size: nothing overlaps or clips.
- [ ] Forced colours: every state still has a form.

## 3. Behaviour

- [ ] By keyboard: every action with Tab, Enter, Space, the arrows and Escape, in a sensible order, with a focus you can see. The skip link works.
- [ ] A layer keeps the focus inside, closes with Escape and gives the focus back to what opened it.
- [ ] Every control has a name. Colour never carries a meaning by itself.
- [ ] What a screen says without moving the focus goes through one `Announcer`; an answer is announced when it is finished.
- [ ] axe (WCAG 2.1 AA) finds nothing in either theme.
- [ ] `prefers-reduced-motion: reduce`: nothing travels, loops stop, state changes still show.
- [ ] Work in progress shows `loading` and cannot be started twice. A failure stays where it happened.

## 4. Commands

In the design-system repository:

```sh
bun install --frozen-lockfile
bun run check                  # types, lint, unit tests, package build, site checks and tests
bun run test:visual:container  # pictures, keyboard and axe; a spec path for one
bun run registry:build         # after a change to shims, the catalogue, the version or the tokens
```

Whole suites are for the end of a piece of work. While you work run the test and the spec you touched: other people use the machine.

In a product run its own checks, and `bun run vendor <folder of the product> --check` from the design-system repository when a copy should match the build.

## 5. Report

- What changed, with pictures before and after, in both themes and at the sizes you looked at.
- The checks you ran and their results; what you did not test and why.
- Any conflict between the product's `DESIGN.md`, the system's `DESIGN.md` and the code.
