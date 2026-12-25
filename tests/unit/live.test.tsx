import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { SignalMeter, createSignal } from "../../packages/ui/src/index";
import { followLevel, soundLevel } from "../../packages/ui/src/recorder-logic";
import { voiceBars } from "../../packages/ui/src/signal";
import { declared, family, uiStyles } from "./read-styles";

const styles = uiStyles();
const moving = "(prefers-reduced-motion: no-preference)";
const forced = "(forced-colors: active)";

// ---------------------------------------------------------------- the level

test("a signal is read, and calls whoever listens only when it changes", () => {
  const level = createSignal();
  const heard: number[] = [];
  const leave = level.subscribe(() => heard.push(level.get()));
  // One that leaves while it is called does not take the next one's turn.
  const once = level.subscribe(() => once());
  const late = level.subscribe(() => heard.push(-level.get()));
  assert.equal(level.get(), 0);
  level.set(0.5);
  level.set(0.5);
  assert.deepEqual(heard, [0.5, -0.5]);
  leave();
  late();
  level.set(0.8);
  assert.deepEqual(heard, [0.5, -0.5]);
  assert.equal(level.get(), 0.8);
  assert.equal(createSignal(0.3).get(), 0.3);
});

/** 43 ms of a voice that holds one note, as an analyser gives it: the note, its octave and a higher one. */
const voice = (hertz: number, endMs: number, loud = 1) =>
  Uint8Array.from({ length: 2048 }, (_, at) => {
    const turn = 2 * Math.PI * hertz * (endMs / 1000 + (at - 2048) / 48_000);
    return Math.round(128 + 127 * 0.22 * loud * (Math.sin(turn) + 0.5 * Math.sin(2 * turn + 1) + 0.3 * Math.sin(5 * turn + 2)));
  });

test("a steady voice does not move the bars, whatever its pitch", () => {
  for (const hertz of [95, 117, 143, 171, 208, 233]) {
    let level = 0;
    const shown: number[] = [];
    for (let frame = 1; frame <= 120; frame += 1) {
      level = followLevel(level, soundLevel(voice(hertz, 100 + (frame * 1000) / 60)), 1000 / 60);
      if (frame > 30) shown.push(level);
    }
    // Of a bar of 20 px, less than a third of one.
    assert.ok(Math.max(...shown) - Math.min(...shown) < 0.02, `${hertz} Hz swings ${Math.max(...shown) - Math.min(...shown)}`);
    assert.ok(level > 0.2 && level < 1, `${hertz} Hz reads ${level}`);
  }
});

test("a louder voice is there in 45 ms and a quieter one in 160, at any frame rate, and silence comes to rest", () => {
  const near = (value: number, expected: number) => assert.ok(Math.abs(value - expected) < 1e-9, `${value} is not ${expected}`);
  const twoThirds = 1 - Math.exp(-1);
  near(followLevel(0.2, 0.8, 45), 0.2 + 0.6 * twoThirds);
  near(followLevel(0.8, 0.2, 160), 0.8 - 0.6 * twoThirds);
  let slow = 0.2;
  let fast = 0.2;
  for (let step = 0; step < 6; step += 1) slow = followLevel(slow, 0.8, 1000 / 60);
  for (let step = 0; step < 12; step += 1) fast = followLevel(fast, 0.8, 1000 / 120);
  near(slow, fast);
  // A clock that did not move, or went back, moves nothing.
  assert.equal(followLevel(0.4, 1, 0), 0.4);
  assert.equal(followLevel(0.4, 1, -16), 0.4);
  let level = 1;
  let frames = 0;
  for (; level > 0; frames += 1) level = followLevel(level, 0, 1000 / 60);
  assert.equal(level, 0);
  assert.ok(frames * (1000 / 60) < 800, `${frames} frames to rest`);
  assert.equal(followLevel(0, 0, 100), 0);
});

test("a microphone in a quiet room reads nothing, though its samples flicker", () => {
  assert.equal(soundLevel(Uint8Array.from({ length: 2048 }, (_, at) => 127 + (at % 3 ? 1 : 0))), 0);
  assert.equal(soundLevel(voice(140, 0, 0.02)), 0);
  assert.ok(soundLevel(voice(140, 0, 0.1)) > 0);
});

test("the bars sway one after another, the middle one the tallest, and never leave their box", () => {
  assert.deepEqual(voiceBars(0, 1234), [0, 0, 0, 0, 0]);
  const seen = [0, 0, 0, 0, 0];
  for (let now = 0; now < 5000; now += 7) {
    voiceBars(3, now).forEach((bar, at) => {
      assert.ok(bar >= 0 && bar <= 1, String(bar));
      seen[at] = Math.max(seen[at]!, bar);
    });
  }
  assert.deepEqual(seen.map((top) => Math.round(top * 100) / 100), [0.52, 0.76, 1, 0.76, 0.52]);
  assert.deepEqual(voiceBars(-1, 0), voiceBars(0, 0));
  assert.notEqual(voiceBars(1, 0)[1], voiceBars(1, 0)[3]);
});

// ---------------------------------------------------------------- the bars

test("the meter: five bars that say nothing, still for a number and left to the voice for a signal", () => {
  const html = renderToStaticMarkup(<SignalMeter className="mine" level={0.6} state="listening" />);
  assert.match(html, /^<span aria-hidden="true" data-skeleton="block" data-slot="signal-meter" class="fui-signal-meter mine" data-state="listening">/);
  assert.equal(html.match(/<i style="--fui-signal:0\.\d+"><\/i>/g)!.length, 5);
  const idle = renderToStaticMarkup(<SignalMeter />);
  assert.match(idle, /data-state="idle"/);
  assert.equal(idle.match(/--fui-signal:0"/g)!.length, 5);
  assert.doesNotMatch(renderToStaticMarkup(<SignalMeter level={createSignal(0.6)} state="listening" />), /style=/);
});

test("the meter moves only by its scale: a voice, a wave, a line that is cut, and still when motion is not wanted", () => {
  const box = declared(styles, ".fui-signal-meter");
  assert.deepEqual([box["inline-size"], box["block-size"], box.color], ["1.25rem", "1.25rem", "var(--fui-light-1)"]);
  assert.equal(declared(styles, '.fui-signal-meter[data-state="idle"]').color, "var(--muted-foreground)");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="failed"]').color, "var(--fui-danger-ink)");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="failed"] > :nth-child(3)').visibility, "hidden");
  // The wave goes from 0.10 to 0.72 of the way from rest to full, a bar 140 ms after the one before it.
  const wave = family("ui", "sound").match(/@keyframes fui-signal-wave \{[\s\S]*?\n {4}\}/)![0];
  assert.deepEqual([...wave.matchAll(/^\s*([\w-]+):/gm)].map((match) => match[1]), ["scale", "animation-timing-function", "scale", "animation-timing-function"]);
  const heights = [...wave.matchAll(/scale: 1\.15 ([\d.]+)/g)].map((match) => (Number(match[1]) - 0.215) / 0.785);
  assert.deepEqual(heights.map((height) => Math.round(height * 100) / 100), [0.1, 0.72]);
  assert.equal(declared(styles, '.fui-signal-meter[data-state="working"] > i', moving).animation, "fui-signal-wave 838ms -560ms infinite");
  assert.deepEqual([2, 3, 4, 5].map((bar) => declared(styles, `.fui-signal-meter[data-state="working"] > :nth-child(${bar})`, moving)["animation-delay"]), ["-420ms", "-280ms", "-140ms", "0ms"]);
  assert.equal(declared(styles, '.fui-signal-meter[data-state="working"] > i')["--fui-signal"], "0.35");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="listening"] > i', "(prefers-reduced-motion: reduce)")["--fui-signal"], "0.35");
  assert.equal(declared(styles, ".fui-signal-meter > i", forced).background, "CanvasText");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="listening"] > i', forced).background, "Highlight");
});
