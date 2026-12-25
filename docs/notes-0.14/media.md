# Notes for 0.14: media

Pictures and their viewer, the players, clips and the voice that reads, `ZoomPan`, dither and brand. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### What left

- **`MoonPhase` and `Starfield`**, with `MoonPhaseProps` and `StarfieldProps`. Only our own site drew them. Use the product's own art, or a `DitherCanvas` with `paint` for the scene and `after` for the stars. The maths of the moon stay at `@fabrials/ui/moon`.
- **`Files`, `Folder` and `File`**, because only our documentation site used them. If you did, copy `packages/ui/src/files.tsx` and its styles from `v0.13.0`. This takes back the sentence of the 0.10 note that offered `Files` as the house file tree.
- **`RepoInfo`**, with `RepoInfoLabels` and the scope `repoInfo` of `LabelsProvider`. It was a link to GitHub with two counts: write `<a href="https://github.com/owner/repo">` with your words, and `formatCount(stars, { compact: true })` for a count.
- **`order`, `stars` and `fixed` of `DitherCanvas`**, with the type `DitherStars`; and of `@fabrials/ui/dither`, `paintField`, `ditherToRamp` and `sortByLuma`. See Dither.
- **The arithmetic of the viewer that nothing called**: `wheelIntent`, `pinchIntent`, `PINCH_IN`, `PINCH_OUT`, `scrollForFocus`, `wheelScale`, `stepScale`, `pinchScale`, `unbrokenSet`, the type `ZoomIntent`, and the field `narrowColumns` of `GalleryLayout`. No product imported one of them.

### Players

- **`VideoPlayer` and `AudioPlayer` need no change where they are drawn.** An import of `AudioPlayer` is 24 KB instead of 181 and one of `VideoPlayer` 27 instead of 184 (minified, without React), because they no longer bring a menu and a tooltip.
- **At first a video is its picture and one key.** The bar comes with the first play. It is a plate at the foot of the picture, 8 px inside it, that rests after 2.5 s while the video plays, and on a phone it is two rows over a third of the picture instead of half. Its captions stand over the plate in Chrome and Safari; Firefox has no way to move them, so there they stay under it while it shows, as they did.
- **`AudioPlayer` has no plate of its own.** It is a row: put it in a card, or on the page. It takes the width it is given, and where that is under 18rem it leaves out the speed.
- **The line of time goes with the sound**, not in steps of a second: a pointer lands where it points, also inside a second. In what lasts less than 20 seconds an arrow moves 1 second, 5 elsewhere, and J and L 10.
- **The speed is the browser's own list** over the figure, a `<select>` named "Speed". A test that opened a menu uses `selectOption`.
- The keys work wherever the focus is in the player, also on its line of time: they worked only on the frame.
- **Labels.** Both players take their words from `LabelsProvider` too, under `player`, and `AnimatedImage` under `animatedImage` (`play`, `pause`). `normalSpeed` is gone. `videoPlayer` and `audioPlayer` are new, what each says it is after its name, and `position`, the words of the line of time ("5 seconds of 1 minute 10 seconds"): a translation adds the three. The sentences of `problems` are the same for both players, and a recording that fails has the link "Open the file" as well.
- **One thing at a time is heard**, so a video without sound does not stop a recording any more: it does when somebody unmutes it.
- `muted` given by the host stays; the sound chosen in another player used to undo it. A `ref` reaches the `<video>` or the `<audio>`. `onClick` and `onDoubleClick` are no longer props of `VideoPlayer`: they were taken and never called.
- Time goes to the right in every language, as in the browsers' own players: the bar is `dir="ltr"` and only its words are translated.

### Pictures, gallery and viewer

- **A gallery has no empty cell.** Where an odd count would leave a hole, the first tile takes its room, on a phone too. Between the tiles is the page, not a grey plate.
- **The line over a tile** (`caption`, `credit`) is one line, and only where the tile is at least 12rem wide. A narrower tile still says it to a screen reader, and the viewer shows it whole.
- "GIF" and "Video" are at the top start of a tile and in its description. The "+N" tile says only how many more there are.
- `onItemError` hears of a picture that failed before the page was hydrated, and hears of each once.
- The words of `MediaGrid` come from `LabelsProvider` too, under `mediaGrid` (`open`, `more`, `video`, `gif`; the type is `MediaGridLabels`). `openLabel`, `moreLabel` and `kindLabel` still win.
- `Image` passes its `ref` to the `<img>`: it was dropped.
- **`ImageViewerProvider` fetches the viewer when a picture is about to be opened** (a pointer over it, the focus on it) or is. A page that has the provider loads 3.5 KB of it, and the 131 of the viewer come with the first picture. The dialog arrives a moment after the first press, so a test that opened it and asked at once waits: `await screen.findByRole("dialog")`.
- Of the viewer: a picture always opens fitted. The zoom key says what it does next and is no longer a pressed key too (`aria-pressed`). Previous, Next and the zoom key keep the focus at the end of the set, where they used to lose it. A zoomed picture moves the way the arrow points in a right-to-left page as well; fitted, the arrows follow the reading. The strip keeps the current picture in its middle. The bars keep clear of the edges of the glass on the side the edge is on. A pinch in Safari, and ⌘ with a sideways wheel, no longer zoom the page under it.
- **On a phone there is always something to press for the next picture.** Under 768 px Previous and Next used to leave the page. With `compact` they stand at the two ends of the dots now, and without `thumbnails` under the picture, in a row as tall as the bar. With the strip, which can be pressed, they are out of sight, and there for a screen reader and for the keyboard, which sees the one it is on. A tap that puts the bars away (`zoomOn="double"`) puts them away too.

### ZoomPan

- **It opens with all of its content in view.** Without `defaultScale` it fits what is larger than the frame, where it used to show its start at full size; what is smaller stays at its own size. `minScale` is the fitted scale unless you give one. `defaultScale={1}` opens it as before.
- **A still one (`interactive={false}`) fits its drawing** to the width of its frame and clips. It drew outside it.
- At rest the wheel and one finger are the page's. Zoomed, they move the drawing.
- Its frame shows the focus over a drawing with a background, which covered it.
- `.fui-zoom-pan-fit` is gone: the key is one of the toolbar, like the others. The words come from `LabelsProvider` too, under `zoomPan`.

### Clips and the voice that reads

- `useClipPlayer` and `useSpeech` keep their shape, and stand on one engine now. What a host can notice: an address that no longer plays is asked for again, in `useSpeech` too; `speak()` settles when the reading is stopped; with `cache={false}` a load that was overtaken is given up; and a host that stops the reader from `onError` stops it.
- A `ClipButton` that is given a `player` does not make another.
- **The speeds of `SpeedToggle` are a `Toggle`, or a `ToggleGroup` with `variant="segmented"`**: each key keeps `aria-pressed`, and `.fui-speed-toggle` is gone. A key that is off leaves the tab order. To stop the change in your `onClick`, call `event.preventBaseUIHandler()`.
- The words come from `LabelsProvider` too: `clipButton`, `clipNote`, `speedToggle`. Two sentences are shorter, "Too many requests at once. Wait a moment." and "You are offline. Check the connection.", so that the key beside them does not say "Try again" a second time.

### Dither and brand

- **`DitherCanvas` reads a ramp in the order it is written**, which is what `order="ramp"` did: delete that prop. For a picture write the ramp from dark to light, in both themes. Without `order`, a picture was spread by the brightness of each colour; it is spread evenly over them now, so look at it. What a contained picture leaves free is the surface behind the canvas, no longer the darkest colour, nor dots of another colour in `mode="channels"`: there, and in `ditherChannels`, what is transparent stays so.
- Draw stars with `after`. Instead of `fixed`, `style={{ position: "fixed" }}`.
- From `@fabrials/ui/dither`: `paintRampField` for `paintField`, and `ditherLumaToRamp` for `ditherToRamp`, both with the ramp in order.
- `DitherScene` and `DitherBand` draw the same dots as before. A canvas fades in 100 ms, as a picture does, instead of 600; `reveal` keeps the time you give it.
- `CornerMarks`: the lines cross on the outermost pixel of the plate in the four corners. At the end and at the foot they stood one pixel outside.
- `ProductLockup`: the name is 16 px in the default size, where it was 15. Every size is a whole number of pixels high: 18 and 32 with a tagline in the default one, as before, and about 1 px less in `sm` and 2 in `lg`. In a header nothing beside it moves up or down. After the default size the links begin 2 to 4 px farther on, and with `lg` and a tagline the header of a sidebar is 58 px high where it was 60. The end of a long name is cut, never its accents.
- `FileThumb` stands on the neutral fill, and under 36 px it is its icon alone: the word did not fit.
- In an `AspectRatio` an `iframe` has no border, and nothing leaves a gap under it.

### Tokens, the device and pressed keys

- `useResolvedTokens` reads again when `class`, `style`, `data-theme` or `data-density` changes on the element or above it, and when the system changes its scheme, its contrast or its forced colours; once for a frame. A token that your own sheet changes with another attribute is not followed: change a class or a style with it.
- `useMediaQuery`, `useIsMobile`, `useHydrated`, `useReducedMotion` and `prefersReducedMotion` answer what they answered. They are one module.
- In forced colours a `Button` with `aria-pressed="true"` has a bar under its words, as a `Toggle` has.

### Styles

These classes match nothing now. No product listed for this release selects one: `fui-clip-button-label`, `fui-files` and its parts, `fui-moon-phase` and its parts, `fui-player-buffered`, `-menu`, `-problem-inline` and `-rate`, `fui-repo-info` and its parts, `fui-speed-toggle`, `fui-star`, `fui-starfield` and its parts, `fui-viewer-credit-text`, `fui-zoom-pan-fit`. Of the attributes, `data-copied` (the copy key of the viewer), `data-fixed` (`DitherCanvas`) and `data-icon-only` (`ClipButton`; its `data-size` starts with `icon`).

## Design

Sentences of `DESIGN.md` to change, with the replacement.

- Surface and finish, the row Focus. "A 2 px Stormlight outline; a field takes a Stormlight edge and its halo" becomes "A 2 px Stormlight outline; a field takes a Stormlight edge and its halo. Over a picture it has a line of the page's colour inside it, so that one of the two is seen on any picture".
- Figures, the row `CornerMarks`, `GridGuides`: add "The marks cross on the outermost pixel of the plate, where its border is when it has one".
- Optional illustration, first bullet. "The ramp's first stop is `"background"`: `DitherCanvas` reads it from…" becomes "A ramp is read in the order it is written: the first colour where there is nothing, the last where there is most light. In a scene the first is `"background"`, which `DitherCanvas` reads from `--fui-dither-bg` (set it to `var(--card)` when the canvas sits on a card), else `--background`; for a picture the ramp goes from dark to light in both themes".
- The vocabulary, "An image loads after mount": where, "`Image`, `FileThumb`, `DitherCanvas`, `data-fui-reveal="in"`".
- The vocabulary, a new row after "A voice is heard": "A recording or a video plays | The line of time goes with the sound, driven by the compositor; React hears of it once a second | `AudioPlayer`, `VideoPlayer`".
- Components, Overlays. "ZoomPan (a viewport that zooms anything)" becomes "ZoomPan (a frame that opens with all of a drawing in view, and zooms it)".
- Components, Docs pieces: "CodePanel, CodeTabs and PackageInstall." `RepoInfo` is out of the sentence already, in the commit that removes it; `Files`/`Folder`/`File` are still in it.
- Components, Media: "Image, AspectRatio, MediaGrid (a mosaic of four, or a gallery of up to eight with no empty cell), ImageViewer (with `ImageViewerProvider` and `ZoomableImage`, which load it when it is about to be opened), VideoPlayer, AudioPlayer (a row with no plate of its own), AnimatedImage (…)", the rest as it is.
- Components, Brand and chrome: `MoonPhase` and `Starfield` go.
- Accessibility, Right to left: add "Time does not turn: the bar of a player and a clock read from left to right in every language, as in the browsers' own players. A zoomed picture moves the way the arrow points".

## Catalogue

- Written again, a row and a sentence for each prop: `image`, `media-grid`, `image-viewer`, `video-player`, `audio-player`, `animated-image`, `zoom-pan`, `clip-button`, `speech`, `export`, `resolved-tokens`, and those of the brand (`dither-canvas`, `dither-scene`, `dither-band`, `corner-marks`, `grid-guides`, `product-lockup`, `file-thumb`). `AspectRatio` is in the entry of `image`.
- Their miniatures in the component gallery are drawn with the pieces themselves; those of the two players and of the viewer, which need a file and a page, as they look.
- **Routes that disappear**: `/docs/moon-phase`, `/docs/starfield`, `/docs/files`, `/docs/repo-info`, and the group "Effects". The site has no redirect for them; `apps/site/next.config.ts` is the place if you want one.
- The file tree of the documentation is `apps/site/components/docs/file-tree.tsx`, on the browser's own `<details>`, with its styles in `docs.css` (`.docs-files`). In MDX it is still `<Files>`, `<Folder>` and `<File>`. The registry had no entry for any of the four pieces.
- Stale after this branch, and not committed: `apps/site/lib/demo-code.generated.ts`. `bun run registry:build` writes it; `apps/site/tests/examples.test.tsx` fails until then, because the file still has the code of `files`.

## Skill

`skills/fabrials-design-system/references/components.md`. The row of `RepoInfo` is out already, in the commit that removes it.

Which piece to use:

```md
| The pictures of a post, a message or a set | `MediaGrid` (`layout="gallery"` for up to eight) inside an `ImageViewerProvider`, with `openWith="viewer"` | A grid of identical cards, a lightbox library |
| A video | `VideoPlayer` (`label`, `poster`, `tracks`; inside `ImageViewer` through `renderMedia`) | `<video controls>` (its controls cannot be styled or translated), a player library |
| A recording | `AudioPlayer`, on the page or in a card: it has no plate of its own | `<audio controls>` |
| A drawing larger than its place | `ZoomPan` (`interactive={false}` inside a page that scrolls) | A drawing cut by its box, a scroll box with no zoom |
```

The pieces, in place of the rows of today:

```md
| `ImageViewerProvider` (`label`, `labels`, `thumbnails`, `renderMedia`, `actions`, `zoomOn`, `compact`, `dragToClose`, `onNearEnd`), `useImageViewer`, `ZoomableImage` (`src`, `full`, `group`, `ratio`, `credit`, `sourceUrl`, `downloadName`), `ImageViewerGroup` | One viewer for every picture below the provider, with nothing wired by hand. It is fetched when a picture is about to be opened, so the provider weighs nothing on a page that opens none; a test waits for the first dialog (`findByRole`). `ZoomableImage` is an `Image` that opens it, a real button named "Open {alt}", and the pictures of one `ImageViewerGroup` open beside each other. Outside a provider it is a plain image, not a dead control, and `useImageViewer()` is `null`, so a piece can fall back |
| `ImageViewer` (`items`, `index`, `onIndexChange`, `onClose`, `actions` `download`, `copy`, `dragToClose`, `zoomOn` `click` or `double`, `compact`, `returnFocus`) | The stage itself, dark in both themes. A picture opens fitted; a click, Z, the wheel or a pinch zooms it, the arrows go to the next one or move a zoomed one. A finger or a pen drags a fitted picture down, and 96 px or a flick closes it. On a phone, `compact` draws up to eight pictures as dots between Previous and Next instead of the strip. The thumbnail stands blurred under the picture while it loads. `ViewerItem` takes `downloadName`, `credit` and `sourceUrl`, so a photo says where it comes from |
| `MediaGrid` (`items`, `layout="gallery"`, `max`, `caption`, `footer`, `empty`, `hideBroken`, `onItemError`, `openWith="viewer"`), `MediaGridItem` (`caption`, `credit`, `sourceUrl`, `downloadName`, `width`, `height`) | The mosaic of four, or a gallery of up to eight with no empty cell. A broken tile leaves the grid and the viewer's set. The line over a tile is one line, on hover, on focus and always on touch, and only where the tile has 12rem for it: what has to be read goes in the text beside it. A tile that is a button is described by its line, never named by it |
| `ZoomPan` (`minScale`, `maxScale`, `defaultScale`, `scale`, `interactive`, `wheel`, `label`, `controls`, `ref`) | A frame that zooms and pans anything, with the gestures of the viewer. It opens with all of its content in view; `defaultScale={1}` opens it at its own size. Ctrl or ⌘ with the wheel zooms around the pointer, two fingers pinch, a plain wheel is the page's until there is more to see. `interactive={false}` inside a page that scrolls: fitted, with no key, no wheel and no tab stop |
| `useClipPlayer({ load, speeds, cache, onError })`, `ClipButton`, `SpeedToggle`, `ClipNote`, `ClipError`, `claimSound`, `releaseSound` | One sound at a time on the page, shared with `AudioPlayer`, `VideoPlayer`, the reader and the microphone: whoever starts stops the holder before, and a silent video does not count. The host's `load` returns the blob and the library keeps it; a clip that comes back late never plays over a newer one. `ClipButton`'s name never changes with its state, so a screen reader hears one button. Give the buttons of one screen one `player` |
| `DitherCanvas` | The engine for a product's own field (telemetry, a night sky), a scene you draw or a picture | `ramp`, read in the order it is written, `field`, `cell`, `reveal`, `paintKey`; also `paint` (`(context, size, theme)`: gradients and shapes at the canvas's working resolution, which must stay stable or be keyed by `paintKey`) and `source` (a picture, dithered onto a ramp from dark to light: `fit`, `tone`, `mode` `ramp` or `channels`, `levels`, `after` for crisp pixels such as stars, `onError` for a picture that cannot be read). `source` wins over `paint`, `paint` over `field`; with a picture the canvas stays invisible until it arrives. Paints once, never loops, and `reveal` animates a field only |
| `useResolvedTokens(names, ref?)`, `resolveColor`, `CHART_TOKENS` | Tokens as `#rrggbb` for what cannot read a custom property: a canvas, a chart library, a diagram renderer. Resolved for that element, and again when a class, a style or the theme changes above it, or the system changes its scheme; empty on the server |
```

And in the same file:

- The row of `FileThumb`: "File previews and type tiles: the picture, or the icon with the type under it (the icon alone under 36 px)".
- The row of `Files`, `Folder`, `File`, their lines in the example under it, and "`Files` for a file tree" in "Other libraries" go.
- The paragraph "`MoonPhase` and `Starfield` are the only sanctioned glow…" goes. The line that imports `lunarPhase` from `@fabrials/ui/moon` stays.
- Nothing in `layout.md`, `style-rules.md` or `checklist.md` names a piece that left.

## Third party

Nothing. No row of `THIRD_PARTY.md` names a module of this area, and nothing in it is adapted from a project of somebody else.

`docs/provenance.md` does not have a row for what came from two of our own products, and the modules no longer say it in their heads. Rows to add:

```md
| `ui/image.tsx` (`Image`, `MediaGrid`), `ui/image-viewer.tsx`, `ui/zoom-logic.ts` | Fabrials | X Tracker's picture frame, the mosaic of a post, the lightbox and its arithmetic |
| `ui/image-viewer-provider.tsx`, `ui/image-viewer-context.tsx` | Fabrials | Radiant's `LightboxProvider` |
| `ui/media-player.tsx`, `ui/player-frame.tsx`, `ui/media-logic.ts` | Fabrials | X Tracker's player and its keys |
| `ui/export.ts`, `ui/resolve-color.ts` | Fabrials | Radiant's `features/core/export`, the copy key of its chat and its renderer theme |
```

And in it: the row of `ui/moon-phase.tsx` becomes `ui/moon-math.ts` (`lunarPhase`), the paragraph "`MoonPhase` and `Starfield` are decorative…" goes, and the row of `dither.ts` loses `ditherToRamp` and `sortByLuma`.

## Requests

- "A `MediaGrid` tile whose picture fails before hydration is not reported to `onItemError`": done.
- "The loading stand-in of `ImageViewer` carries a 6 px blur": still the owner's. It is a still picture under another, not a motion.
- "`Attachments` draws its own upload ring and file preview instead of … `FileThumb`": not touched here.

## Tokens

None needed, and none left without a user.

## After the merge

- **index.** Two things to do in one go, by whoever takes the internals out (verdicts internals 2, 11 and 13): delete `export * from "./media-logic";` and the list from `"./zoom-logic"` under it, which has the names that lived in the first file; and write `export { prefersReducedMotion, useHydrated, useIsMobile, useMediaQuery, useReducedMotion } from "./device";`, which leaves `REDUCED_MOTION_QUERY` inside. Words for the note: "The arithmetic behind the media pieces (`clamp`, `formatClock`, `SPEEDS`, `dragAxis` and the others of `media-logic`) is no longer exported. A host that draws its own list of speeds writes the numbers: 0.5, 0.75, 1, 1.25, 1.5, 2." `export * from "./moon-math"` is there still, for the change that leaves it at `@fabrials/ui/moon`; the module imports nothing.
- **Imports.** `use-media-query.ts`, `use-hydrated.ts` and `reduced-motion.ts` are `device.ts`. A branch that has not merged this one and imports one of the three joins without a conflict, and then does not build.
- **code.** `StepControls` can take `SpeedGroup` (`speed-group.tsx`), which the other choosers of a speed are made of; `.fui-step-controls-speed` goes with that. Words for the note: "The speeds of `StepControls` are a `ToggleGroup`: each key keeps `aria-pressed`, and `.fui-step-controls-speed` is gone."
- **A pressed `Button` in forced colours** has its bar from `button.css` now. The copies in `learning.css` (`.fui-step-controls-speed`) and in ai-ui's `message.css` (`.fui-message-action`) can go.
- **Pictures.** New: `brand-*` and `zoom-pan-*`, six each, and the twelve of the players, which `players.spec.ts` takes now with the sound held at one place. The twelve that `foundation.spec.ts` took of them (`players-video-*`, `players-sound-*`) and the six of `effects-gallery` have no test any more: delete them. Changed: `media-012-*`, the sound bench and the recorder, the docs pieces, the labels, the pieces of the shell bench (its canvases), the lockups and what has one (the sidebar's header, the site's header and foot), and the file thumbnails.
- **The table of props of the site** breaks long names in the middle of a word ("ViewerItem.captio", "n"): its first column is 20 % of the table, and 447 of 1,758 rows, in 91 entries, have a name of more than 17 characters. A `<wbr />` after each dot, parenthesis and comma is enough: in `ApiTable` (`apps/site/app/(docs)/docs/[slug]/page.tsx`, and the copy *blocks* makes), split the name on `/(?<=[.(,])/`.
- **ai-ui** still imports `copyImage` from the index (`generation-frame.tsx`); the subpath `@fabrials/ui/export` has it, for when it leaves the index.
