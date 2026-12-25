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

### Recorder panel

- **One row that keeps its height**, 68 px and 76 with 44 px keys, from the microphone to the take. What happened is on the row; what to do and the other way to answer are in a line under it. The plate is `.fui-recorder-row`: the root has no padding, edge or background. `data-status`, `data-pending` and the way the focus follows the steps stay.
- **`RecorderPanelView` is gone**, and its type `RecorderPanelViewProps`. `RecorderPanel` takes a `recorder`, which is a plain object, so a story or a test passes one it made up:

  ```tsx
  const recorder: Recorder = {
    status: "recording",
    elapsedMs: 7_000,
    level: createSignal(0.6),
    maxDurationMs: 40_000,
    blob: null,
    url: null,
    durationMs: 0,
    tooShort: false,
    autoStopped: false,
    failure: null,
    supported: true,
    start: async () => {},
    stop: () => {},
    reset: () => {},
  };

  <RecorderPanel recorder={recorder} />;
  ```

- `showLevel` is gone: the bars follow the voice. `useRecorder({ level: false })` measures nothing, and the bars stay at rest.
- `onAgain` is gone. What has to go with a dropped take goes when `recorder.status` is no longer `"recorded"`.
- `pending` takes the keys away until the work ends; the primary key used to stay, busy.
- `fallback` is a line of text under the row, so give it a link or a `Button variant="link"`. It is there in every step, and while you work on a take only once the note says that it is still working.
- **Labels.** The panel takes them from `LabelsProvider` too, under `recorder`. A translation has to add the new ones, or they fall back to English:

  | It was | It is |
  | --- | --- |
  | `region`, the group's name | `title`, which is on the row as well before the first take |
  | `denied`, `noMicrophone`, `busy`, `error`, `unsupported`, `tooShort`: one long sentence each | The same keys, a short sentence without its full stop, and what to do in `deniedFix`, `noMicrophoneFix`, `busyFix`, `errorFix`, `unsupportedFix`, `tooShortFix` |
  | `limit`, "Up to 0:40." | `limit`, "up to 0:40", muted beside the title |
  | | `of`, "of 0:40", beside the clock; `cancel`, the key that gives up waiting for the microphone |

### Dictation key

- **A `VoiceInputButton` you already have needs no change.** It is the microphone at rest, five bars and a clock on a neutral plate while it records, a wave and "Transcribing" while the words come, and a cut line with the sentence beside it when it fails. Pressing it then tries again. No plate and no sentence of it is red, only the cut line.
- The sentence of a failure is on screen beside the key now. A toast from `onError` says it a second time: keep it where the composer is too narrow for the sentence, or drop it. Without `onNotice`, the key also says that nothing was heard; it said nothing.
- Put the key last in the composer's `tools`. It opens into the room its row has left, so the keys beside it keep their place, down to a phone of 320 px.
- **`showLevel` is gone**: delete the prop. The bars always follow the voice.
- **`recorder` is new**: your own `useRecorder`, for another stream or another limit, or to show the same voice elsewhere (a `LivePill`).
- **`VoiceInputButtonView` is gone**, and the types `VoiceInputButtonViewProps` and `VoiceInputStatus`: pass a `recorder` you made up, as above.
- `className` lands on the key with its sentence (`span.fui-voice`), no longer on the `<button>`.
- The key has no `aria-pressed`: its name already changes, from "Dictate" to "Stop recording". A test that looked for it uses the name.
- It asks for the microphone as `useRecorder` does, with echo cancellation and noise suppression. To ask for something else, give it your own `recorder`.
- Labels: `remaining` is new, `(time) => "0:46 left"`, which was fixed in English. The other keys stay, with shorter sentences.
- **The microphone helpers of `@fabrials/ai-ui` are gone.** The recorder of `@fabrials/ui` answers the same questions:

  | It was | Write |
  | --- | --- |
  | `isVoiceInputSupported()` | `useRecorder().supported` |
  | `DEFAULT_MAX_RECORDING_MS` | `recorder.maxDurationMs`, or your own `maxDurationMs` |
  | `pickRecorderMimeType()` and its list | nothing: the recorder picks. `useRecorder({ mimeTypes })` for a list of your own |
  | `describeMicError(error, labels)` | `recorder.failure?.status` (`"denied"`, `"no-microphone"`, `"busy"`, `"error"`) and your words |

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
- Of the recorder, `fui-recorder-action`, `-actions`, `-clock`, `-dot`, `-fallback`, `-hint`, `-level`, `-line`, `-live`, `-meter`, `-meter-fill` and `-status` match nothing now. The products listed for this release select none of them.
- Of the dictation key, neither do `fui-voice-dot`, `-icon`, `-level` and `-timer`, and no product selects them either.
