import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { AnimatedImage, AudioPlayer, LabelsProvider, VideoPlayer } from "@fabrials/ui";
import { keyAction, mayAnimate, playbackProblem } from "../../packages/ui/src/media-logic";
import { declared, family, uiStyles } from "./read-styles";

const styles = uiStyles();

test("video: a named, focusable player on the dark tokens; before the first play, the picture and one key", () => {
  const html = renderToStaticMarkup(
    <VideoPlayer src="clip.webm" poster="still.png" label="The harbour" width={640} height={360} tracks={[{ src: "en.vtt", srcLang: "en", label: "English" }]} />,
  );
  assert.match(html, /role="group" aria-label="The harbour" aria-roledescription="video player" tabindex="0"/);
  assert.match(html, /class="dark fui-player fui-video-player" data-theme="dark"/);
  assert.match(html, /data-state="idle"/);
  assert.doesNotMatch(html, /<video[^>]*controls/);
  assert.match(html, /<video[^>]*preload="metadata"/);
  assert.match(html, /<video[^>]*playsInline=""/i);
  assert.match(html, /<track src="en.vtt" srcLang="en" label="English" kind="captions"/i);
  assert.match(html, /--fui-aspect-ratio:1\.7777/);
  assert.deepEqual(html.match(/<button[^>]*aria-label="[^"]*"/g)?.map((key) => key.match(/aria-label="([^"]*)"/)![1]), ["Play"]);
  assert.match(renderToStaticMarkup(<VideoPlayer src="clip.webm" label="The harbour" preload="none" />), /<video[^>]*preload="none"/);
});

test("audio: the title, then play, the line of time, the clock, the sound and the speed; no full screen and no captions", () => {
  const html = renderToStaticMarkup(<AudioPlayer src="note.webm" label="Voice note" title="A voice note" />);
  assert.match(html, /aria-roledescription="audio player"/);
  assert.match(html, /<div class="fui-audio-player-title">A voice note<\/div>/);
  assert.deepEqual(
    html.match(/aria-label="[^"]*"/g)?.map((name) => name.slice(12, -1)),
    ["Voice note", "Play", "Seek", "Mute", "Volume", "Speed"],
  );
  // The line of time is the browser's own range, off until the length is known; the speed is its own list.
  assert.match(html, /<input[^>]*max="0"[^>]*aria-label="Seek"[^>]*type="range"[^>]*disabled=""/);
  assert.match(html, /<select aria-label="Speed"><option value="0\.5">0\.5×<\/option>.*<option value="1" selected="">1×<\/option>.*<option value="2">2×<\/option><\/select>/);
  // Time runs to the right in every language.
  assert.match(html, /<div class="fui-player-bar" dir="ltr">/);
});

test("every word of a player and of an animation can be set once for the page", () => {
  const html = renderToStaticMarkup(
    <LabelsProvider labels={{ player: { audioPlayer: "reproductor de audio", videoPlayer: "reproductor de vídeo", play: "Reproducir" }, animatedImage: { play: "Animar" } }} locale="es">
      <AudioPlayer src="note.webm" label="Nota" />
      <VideoPlayer src="clip.webm" label="El puerto" />
      <AnimatedImage src="loop.webm" alt="Luz" />
      <AnimatedImage src="loop.webm" alt="Luz" playLabel="Mover" />
    </LabelsProvider>,
  );
  for (const said of [
    'aria-roledescription="reproductor de audio"',
    'aria-roledescription="reproductor de vídeo"',
    'aria-label="Reproducir"',
    'aria-label="Animar"',
    'aria-label="Mover"',
    '<option value="0.5">0,5×</option>',
  ])
    assert.ok(html.includes(said), said);
});

test("animations: one named frame, still media hidden from assistive technology, a pause button that always exists", () => {
  const gif = renderToStaticMarkup(<AnimatedImage src="loop.gif" alt="Copper light" type="image" width={240} height={135} />);
  assert.match(gif, /<span class="fui-animated-image-frame" role="img" aria-label="Copper light">/);
  assert.match(gif, /<img src="loop.gif" alt=""/);
  assert.match(gif, /<canvas aria-hidden="true" class="fui-animated-image-still" data-hidden=""/);
  assert.match(gif, /aria-label="Play animation"/);
  const loop = renderToStaticMarkup(<AnimatedImage src="loop.webm" alt="Drift" poster="still.png" badge={null} />);
  assert.match(loop, /<video src="loop.webm" poster="still.png" muted="" loop="" playsInline="" preload="metadata" aria-hidden="true"/i);
  assert.doesNotMatch(loop, /fui-animated-image-badge/);
});

test("rules: animations move only on screen, in front and with motion allowed; failures are said in words", () => {
  assert.equal(mayAnimate({ visibleRatio: 0.6, tabHidden: false, reducedMotion: false }), true);
  assert.equal(mayAnimate({ visibleRatio: 0.4, tabHidden: false, reducedMotion: false }), false);
  assert.equal(mayAnimate({ visibleRatio: 1, tabHidden: true, reducedMotion: false }), false);
  assert.equal(mayAnimate({ visibleRatio: 1, tabHidden: false, reducedMotion: true }), false);
  const words = { network: "n", decode: "d", source: "s", other: "o" };
  assert.deepEqual([undefined, 1, 2, 3, 4].map((code) => playbackProblem(code, words)), ["o", "o", "n", "d", "s"]);
});

test("the arrows go as far as the player says: a second of a short clip, five of a long one", () => {
  assert.deepEqual(keyAction("ArrowRight"), { type: "seek", by: 5 });
  assert.deepEqual(keyAction("ArrowLeft", { seekStep: 1 }), { type: "seek", by: -1 });
  assert.deepEqual(keyAction("l", { seekStep: 1 }), { type: "seek", by: 10 });
});

test("the controls of a video stand on the picture as a flat plate; those of a recording have none", () => {
  const plate = declared(styles, ".fui-video-player > .fui-player-bar");
  assert.equal(plate.background, "var(--fui-media-scrim-strong)");
  assert.equal(plate["inset-inline"], "var(--fui-space-2)");
  assert.equal(plate["inset-block-end"], "var(--fui-space-2)");
  assert.equal(plate["border-radius"], "var(--fui-radius-md)");
  assert.doesNotMatch(family("ui", "media"), /gradient\(/); // the whole media family: the viewer and the gallery keep to it too
  for (const property of ["background", "border", "box-shadow", "padding"]) assert.equal(declared(styles, ".fui-audio-player")[property], undefined, property);
});

test("a narrow video has the line of time over the keys, and the volume gives way", () => {
  assert.equal(declared(styles, ".fui-video-player > .fui-player-bar::before", "@container (max-width: 36rem)")["flex-basis"], "100%");
  assert.equal(declared(styles, ".fui-video-player .fui-player-seek", "@container (max-width: 36rem)").order, "-2");
  assert.equal(declared(styles, ".fui-player-volume", "@container (max-width: 30rem)").display, "none");
});

test("forced colours: the line of time keeps its parts, and captions that are on have a bar", () => {
  const forced = "@media (forced-colors: active)";
  assert.equal(declared(styles, ".fui-player-line-track", forced).background, "GrayText");
  assert.equal(declared(styles, ".fui-player-line-track > .fui-player-line-run", forced).background, "Highlight");
  assert.equal(declared(styles, ".fui-player-line-thumb::after", forced).background, "ButtonText");
  assert.equal(declared(styles, '.fui-button[aria-pressed="true"]::after', forced).background, "Highlight");
});
