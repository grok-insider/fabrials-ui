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

- **`LiveText`** is only the words: `text`, whole, each time it changes, and `done`. A word on screen keeps its place and never fades again; what is new comes in, word by word, or character by character where words have no spaces. It wraps, orders and copies as plain text. It is not a live region, or a screen reader would hear every correction: announce the final text where it lands (`useAnnounce`).
- **`SignalMeter`** is only the bars: `state` (`"idle"`, `"listening"`, `"working"`, `"failed"`) and `level`. It is decorative: the words beside it say the state.

### Styles

- `WorkingLight` goes at one pace along a wide surface: it used to crawl past the middle and whip round the ends. Its ring is the same width on every side of the surface.
