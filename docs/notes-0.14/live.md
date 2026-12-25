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
- `disabled` starts no recording, and one that is running can still be stopped: it could not.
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

- **`LivePill`** says what a voice is doing over the page it was called from: `state` (`"listening"`, `"working"`, `"done"`, `"failed"`), `label` (the state in words), `text` (all of it so far, each time it changes), `settled` (how many of its first characters will not change any more), `level` (a number or a `Signal`) and `action`, one key at its end. It keeps one height, opens as the words come and draws no frame at rest. While it listens it keeps the room of a word that is corrected, so the words that are settled do not go to and fro with it. The words read their own way, so Arabic in an English page still shows its newest end; a `label` that does not fit shows its start. Where it sits, the key that opens it, Escape and the focus are yours:

  ```tsx
  <LivePill
    state="listening"
    label="Listening"
    level={recorder.level}
    text={committed + preview}
    settled={committed.length}
    style={{ position: "fixed", insetInline: "1.5rem", insetBlockEnd: "1.5rem", marginInline: "auto", inlineSize: "fit-content" }}
  />
  ```

- **`LiveText`** is only the words: `text`, whole, each time it changes, `settled` and `done`. A word that can still be corrected is muted, and takes its ink where it stands once all of it is settled; a host that does not pass `settled` has every word in ink. A word on screen keeps its place and never fades again; what is new comes in, word by word, or character by character where words have no spaces. It wraps, orders and copies as plain text. It is not a live region, or a screen reader would hear every correction: announce the final text where it lands (`useAnnounce`).
- **`SignalMeter`** is only the bars: `state` (`"idle"`, `"listening"`, `"working"`, `"failed"`) and `level`. It is decorative: the words beside it say the state.
- The types are `Signal`, `LivePillProps`, `LiveTextProps` and `SignalMeterProps`.

### Styles

- `WorkingLight` keeps its pace along a wide surface: it used to crawl past the middle and whip round the ends. Its ring is the same width on every side, a whole number of device pixels: 1 px on a screen at 100 %, where two of its sides were 2.
- The light covers the edge of its host. In a `Card`, which has none and clips what leaves it, it was cut away; it lies inside now. A surface of your own without an edge sets `--fui-light-inset: 0px`.
- Of the recorder, `fui-recorder-action`, `-actions`, `-clock`, `-dot`, `-fallback`, `-hint`, `-level`, `-line`, `-live`, `-meter`, `-meter-fill` and `-status` match nothing now. The products listed for this release select none of them.
- Of the dictation key, neither do `fui-voice-dot`, `-icon`, `-level` and `-timer`, and no product selects them either.

## Design

Sentences of `DESIGN.md` to change, with the replacement.

- Space, density and shape, Corners. "…the tracks of progress and sliders, and the live pill" becomes "…the tracks of progress and sliders, and the live pill with the key at its end".
- Surface and finish. "No glow, no coloured shadow, no glass, no gradient as decoration or text. The working light is the only exception, and it exists only while something works." becomes "… Two lights are the exception: the working light, while something works, and the rim of the live pill with a faint wash inside its plate, while a voice is heard. Nothing shines outside a plate."
- Motion, The set. "A size that follows live data (the width of a transcript) uses `--fui-ease-spring` in `--fui-duration-spring`, a spring that never overshoots." becomes "A plate that takes the place and size of the next one uses `--fui-ease-spring` in `--fui-duration-spring`. A size that follows live data (the width of a transcript) goes on a critically damped spring of 200 ms that takes each new target with the speed it had (`LivePill`): no curve of a fixed length can, and none of this overshoots."
- Motion, rule 1. "A line at work shows a mark, or words that breathe, or the light, never two." The pill and the row of the recorder show two while a voice is worked out: the wave of the five bars and the light. Add: "A voice is the one exception: the bars that listened a moment ago wave while the light turns."
- Motion, rule 2. "What repeats moves only `opacity`, `translate`, `rotate` or `scale`": add "or `transform`, where one has to happen inside another (the working light turns inside its own stretch)".
- Motion, The vocabulary, "Words arrive while someone speaks": "The room opens first, then the new word fades in; a word already there never moves" becomes "The new words fade in one after another while the room opens; a word already there keeps its place in the line".
- Components, Answers and steps: after "RecorderPanel with `useRecorder`" add "LivePill with LiveText and SignalMeter (`createSignal` for a level that is not the recorder's)".

## Catalogue

- `recorder-panel` and `voice-input` are written again: each prop has its own row. `voice-input` has an example set.
- New entry `live-pill`, for `LivePill`, `LiveText`, `SignalMeter` and `createSignal`, with its example set. No route disappears.
- The demos and the specimens (the miniatures of the component gallery) of the three are new.
- `apps/site/lib/demo-code.generated.ts` is stale after this branch and is not committed: `bun run registry:build` writes it. Nothing else that is generated changes.

## Skill

Rows of `skills/fabrials-design-system/references/components.md`, whole. The first replaces that of `useRecorder`, `RecorderPanel` and `RecorderPanelView`, the second is new and goes after it, and the third replaces that of `VoiceInputButton` and `VoiceInputButtonView`.

```md
| `useRecorder({ maxDurationMs, minDurationMs, getStream, ... })`, `RecorderPanel` | A spoken answer in one row that keeps its height: record, stop, listen back, then use the take or record again. The take stays on the device until the host sends it, and it stops itself at the limit. Blocked, no microphone, unsupported, in use and too short each say what happened and what to do; `fallback` is the other way to answer, a link or a `Button variant="link"`. The focus goes with the key of each step. `level` is a signal: hand it to a `SignalMeter`, never copy it into state. A story or a test passes a recorder it made up |
| `LivePill`, `LiveText`, `SignalMeter`, `createSignal` | What a voice is doing, over the page it was called from. `LivePill` is one round line with the bars, the words and one key: the host places it (bottom centre), opens and closes it with a key, owns Escape and the focus, and announces the final text where it lands. `LiveText` alone is a transcript: pass all the text so far each time, and a word on screen never moves. `settled` is how many characters of it are sure (`committed.length`): the words after them are muted until they are. `SignalMeter` alone stands beside words that say the state. `createSignal` is a level of the host's own, set many times a second without a render |
| `VoiceInputButton`, `insertDictation` | Dictation in one key: press to record, press again and the words come back. The microphone is asked for only after a press. Put it last in the composer's `tools`: it opens into the room its row has left. A failure is said beside the key, and pressing it tries again. `recorder` takes a `useRecorder` of the host's; `unsupportedFallback` is what a browser that cannot record shows instead of nothing |
```

`useSlow` keeps its row until it leaves the index (see After the merge); a panel says that work is slow with `pending` and `slowAfterMs`.

## Third party

Nothing. The bars, the words and the spring are adapted from Timbre, which is the owner's own code; the modules say so in a line.

## Requests

- From Radiant, "`VoiceInputButton` sends what it hears at once: no listening back, no typing instead, one error sentence" (`0.12 B4`): closed. `RecorderPanel` listens back and keeps the other way to answer in reach, and both pieces have a sentence for each failure.

## Tokens

- None needed. The pill's spring is not a token: see Design, The set.
- `--fui-ease-spring` and `--fui-duration-spring` have no user in this area. *shell* uses both for the panel of a `NavigationMenu`, so they stay; their comments in `tokens.css` ("a size that follows live data") should say "a plate that takes the place and size of the next one".

## After the merge

What gets simpler, or needs a look, once the other areas are in.

- **Pictures.** `live-*` are new. `sound-*` lose the recorder, whose states are now in `Tests/Live`. `ai-chat-voice-input-*`, `ai-chat-composer-*` and `ai-rtl-*` have the new key, and every picture with a `WorkingLight` at work has its new ring.
- **media.** `RecorderPanel` plays its take with the whole `AudioPlayer` and hides its mute, volume and speed keys under `.fui-recorder-take` in `sound.css`, where it also thins the track. A short form of the player, or its parts, takes those rules out. `measureTake` needs `onLoadedMetadata` to reach the `<audio>`, as it does today.
- **chat.** `composer.css` lets the dictation key open into its row with two `:has(> .fui-voice)` rules, on `.fui-composer-tools` and `.fui-composer-actions`. If the foot of the composer is laid out again, the room can be given there. The composer's demo and its story (`ui-demos.tsx`, `ai-chat.stories.tsx`) put the key in `trailing`, where it opens away from the send key; last in `tools` is the better place.
- **site.** The API table prints the backticks of a description as they are; drawn as code, the entries of these pieces read better. The rule that made every `[data-slot="button"]` 44 px tall on a coarse pointer stretched the round key of the pill and the line under the recorder; it is gone in `ui/craft-base`, and should stay gone.
- **index** (the exports that leave at the end, internals 3). Nothing of this area needs these in the index of `@fabrials/ui`: `silenceAll`, `holdsSound`, `speechChunks`, `matchVoice`, `useSlow`, `DEFAULT_MIN_RECORDING_MS`, `RECORDER_MIME_TYPES`, `pickRecordingMimeType`, `classifyMicError`, `canRecord`. The types `MicFailure`, `RecorderStatus` and `RecorderTake` stay. `canRecord` is named by the catalogue entry `recorder-panel` and has a row there: both go with it. `RecorderPanelView` and `RecorderPanelViewProps`, which the verdict still lists, are gone already.
