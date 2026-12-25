# Notes for 0.14: live

The recorder, the dictation key, and the pieces that show a voice: `SignalMeter`, `LiveText` and `LivePill`. Folded into `docs/migration-0.14.md`, `DESIGN.md` and the skill when the release is made.

## Migration

### A level is a signal

- **`useRecorder().level` is a `Signal`**, no longer a number: `{ get(), subscribe(onChange) }`, the same one for as long as the hook lives. It renders nothing by itself. Hand it to a `SignalMeter`, `<SignalMeter state="listening" level={recorder.level} />`, or write an element of your own as it changes:

  ```tsx
  useEffect(
    () => recorder.level.subscribe(() => bar.current?.style.setProperty("scale", `1 ${recorder.level.get()}`)),
    [recorder.level],
  );
  ```

  `onLevel` is called each time the level is measured: once a frame while there is a voice, ten times a second in silence. A host that wants the number as state sets it there, and pays a render for each.
- **`elapsedMs` is in whole seconds while it records**; it ticked five times a second. A screen that records renders once a second, where it rendered more than fifty times. The length of a take (`durationMs`) is exact, as before.
- The level is smoothed, up in 45 ms and down in 160, so a steady voice no longer flickers. A quiet room is 0.
- While the tab is hidden nothing is measured and the clock waits. The recording goes on, and the limit still ends it.
- New: `createSignal(initial)` makes a `Signal` with a `set`, for a voice that comes from elsewhere (an analyser of your own, a socket, a native bridge).

### New: the pieces of a voice

- **`LivePill`** says what a voice is doing over the page it was called from: `state` (`"listening"`, `"working"`, `"done"`, `"failed"`), `label` (the state in words), `text` (all of it so far, each time it changes), `level` (a number or a `Signal`) and `action`, one key at its end. It keeps one height, opens as the words come and draws no frame at rest. Where it sits, the key that opens it, Escape and the focus are yours:

  ```tsx
  <LivePill
    state="listening"
    label="Listening"
    level={recorder.level}
    text={soFar}
    style={{ position: "fixed", insetInline: "1.5rem", insetBlockEnd: "1.5rem", marginInline: "auto", inlineSize: "fit-content" }}
  />
  ```

- **`LiveText`** is only the words: `text`, whole, each time it changes, and `done`. A word on screen keeps its place and never fades again; what is new comes in, word by word, or character by character where words have no spaces. It wraps, orders and copies as plain text. It is not a live region, or a screen reader would hear every correction: announce the final text where it lands (`useAnnounce`).
- **`SignalMeter`** is only the bars: `state` (`"idle"`, `"listening"`, `"working"`, `"failed"`) and `level`. It is decorative: the words beside it say the state.
- The types are `Signal`, `LivePillProps`, `LiveTextProps` and `SignalMeterProps`.

### Styles

- `WorkingLight` goes at one pace along a wide surface: it used to crawl past the middle and whip round the ends. Its ring is the same width on every side of the surface.
