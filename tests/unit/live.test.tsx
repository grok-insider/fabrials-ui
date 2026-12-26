import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { IconButton, LivePill, LiveText, SignalMeter, createSignal } from "../../packages/ui/src/index";
import { LIVE_FADE_MS, LIVE_HOLD_MS, liveTokens, matchWords, sharedStart, wholeScript, writeScript, type LiveScript } from "../../packages/ui/src/live-text-logic";
import { LEVEL_SAMPLES, followLevel, soundLevel } from "../../packages/ui/src/recorder-logic";
import { voiceBars } from "../../packages/ui/src/signal";
import { SPRING_FRAME_MS, springAt, springFrames, springTo } from "../../packages/ui/src/spring";
import { declared, family, uiStyles } from "./read-styles";

const styles = uiStyles();
const moving = "(prefers-reduced-motion: no-preference)";
const forced = "(forced-colors: active)";

// ---------------------------------------------------------------- the level

test("a signal is read, and calls whoever listens only when it changes", () => {
  const level = createSignal();
  const heard: number[] = [];
  const leave = level.subscribe(() => heard.push(level.get()));
  // One that leaves while it is called does not take the next one's turn, and one that has left is not called.
  const once = level.subscribe(() => {
    once();
    gone();
  });
  const late = level.subscribe(() => heard.push(-level.get()));
  const gone = level.subscribe(() => heard.push(Number.NaN));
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

/** One look at a voice that holds one note, as an analyser gives it: the note, its octave and a higher one. */
const voice = (hertz: number, endMs: number, loud = 1) =>
  Uint8Array.from({ length: LEVEL_SAMPLES }, (_, at) => {
    const turn = 2 * Math.PI * hertz * (endMs / 1000 + (at - LEVEL_SAMPLES) / 48_000);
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
  for (; level > 0 && frames < 100; frames += 1) level = followLevel(level, 0, 1000 / 60);
  assert.equal(level, 0);
  assert.ok(frames * (1000 / 60) < 800, `${frames} frames to rest`);
  assert.equal(followLevel(0, 0, 100), 0);
});

test("a microphone in a quiet room reads nothing, though its samples flicker", () => {
  assert.equal(soundLevel(Uint8Array.from({ length: LEVEL_SAMPLES }, (_, at) => 127 + (at % 3 ? 1 : 0))), 0);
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
  // Below nothing, and what is not a number, is silence: a bar with no height to go to would stand at its full one.
  for (const level of [-1, Number.NaN]) assert.deepEqual(voiceBars(level, 0), [0, 0, 0, 0, 0]);
  assert.notEqual(voiceBars(1, 0)[1], voiceBars(1, 0)[3]);
});

// ---------------------------------------------------------------- the words

const says = (script: LiveScript) => script.pieces.map((piece) => piece.text).join("");
const texts = (script: LiveScript) => script.pieces.map((piece) => piece.text);
/** Versions one after another, each at its time. */
const heard = (...versions: [text: string, at: number][]) => versions.reduce((script, [text, at]) => writeScript(script, text, at), wholeScript(""));

test("a text at first paint is there, in one piece", () => {
  assert.deepEqual(wholeScript("Move the review").pieces.map(({ text, delay }) => [text, delay]), [["Move the review", null]]);
  assert.deepEqual(wholeScript("").pieces, []);
});

test("what is the same keeps its pieces, and only what is new comes in", () => {
  const before = heard(["Move the", 0]);
  const after = writeScript(before, "Move the review", 100);
  assert.deepEqual(texts(after), ["Move", " the", " review"]);
  assert.equal(after.pieces[0], before.pieces[0]);
  assert.equal(after.pieces[1], before.pieces[1]);
  // The same version again changes nothing, not even the object: there is nothing to render.
  assert.equal(writeScript(after, "Move the review", 200), after);
});

test("a correction touches only its own word, and a word whose ending changes keeps its beginning", () => {
  const before = heard(["one two three", 0]);
  const other = writeScript(before, "one six three", 50);
  assert.deepEqual(texts(other), ["one", " six", " three"]);
  assert.equal(other.pieces[0], before.pieces[0]);
  assert.equal(other.pieces[2], before.pieces[2]);

  const longer = writeScript(heard(["hablan", 0]), "hablando claro", 50);
  assert.deepEqual(texts(longer), ["hablan", "do", " claro"]);
  assert.equal(longer.pieces[0]!.id, 1);

  assert.deepEqual(texts(writeScript(heard(["reviewed", 0]), "reviewer", 60)), ["reviewe", "r"]);
});

test("a stretch cut in the middle of its fade goes on with it on both sides of the correction", () => {
  const page = Array.from({ length: 256 }, (_, at) => `w${at}`);
  const pasted = heard([page.join(" "), 1000]);
  assert.equal(pasted.pieces[0]!.text, "w0 w1 w2 w3");
  const cut = writeScript(pasted, page.with(1, "x").join(" "), 1060);
  assert.deepEqual(cut.pieces.slice(0, 3).map(({ text, delay }) => [text, delay]), [["w0", 0], [" x", 0], [" w2 w3", -60]]);
  assert.equal(cut.pieces[0]!.id, pasted.pieces[0]!.id);
  assert.equal(cut.pieces[3], pasted.pieces[1]);
});

test("a word that stays is the same element through 20 versions of the text", () => {
  const words = "Move the review to Thursday at ten and ask Marta for the two invoices that are missing from the folder of June".split(" ");
  let script = wholeScript("");
  let first: number | undefined;
  for (let version = 1; version <= 20; version += 1) {
    // Every third version corrects the word before the last one.
    const said = words.slice(0, version + 1);
    if (version % 3 === 0) said[version - 1] = "something";
    script = writeScript(script, said.join(" "), version * 180);
    first ??= script.pieces[1]!.id;
    assert.equal(script.pieces.find((piece) => piece.text === " the")!.id, first, `version ${version}`);
  }
  assert.equal(script.pieces.find((piece) => piece.text === " the")!.delay, null);
});

test("new words share the time a version takes to come, the first at once and none after 220 ms", () => {
  const all = (script: LiveScript) => script.pieces.map((piece) => piece.delay!);
  const many = heard(["a b c d e f g h i j k l m n", 0]);
  assert.equal(all(many)[0], 0);
  assert.equal(Math.max(...all(many)), LIVE_HOLD_MS);
  assert.deepEqual(all(many), [...all(many)].sort((one, other) => one - other));
  // Versions that come every 80 ms hurry them.
  let quick = wholeScript("");
  let text = "";
  for (let at = 0; at < 30; at += 1) quick = writeScript(quick, (text += `${at ? " " : ""}word word`), at * 80);
  assert.ok(quick.pieces.at(-1)!.delay! < 60, String(quick.pieces.at(-1)!.delay));
  // One word that arrives while others wait does not pass them.
  const waiting = heard(["one two three four", 0]);
  const last = waiting.pieces.at(-1)!;
  const behind = writeScript(waiting, "one two three four five", 20).pieces.at(-1)!;
  assert.ok(behind.born >= last.born, `${behind.born} is before ${last.born}`);
});

test("once it is in, a word has no fade to begin again; the last version leaves nothing to come in", () => {
  const before = heard(["one two", 0]);
  const later = writeScript(before, "one two three", LIVE_HOLD_MS + LIVE_FADE_MS);
  assert.deepEqual(later.pieces.map((piece) => piece.delay), [null, null, 0]);
  assert.deepEqual(later.pieces.slice(0, 2).map((piece) => piece.id), before.pieces.map((piece) => piece.id));
  const done = writeScript(before, "one two", 10, true);
  assert.deepEqual(done.pieces.map((piece) => piece.delay), [null, null]);
  assert.deepEqual(done.pieces.map((piece) => piece.id), before.pieces.map((piece) => piece.id));
  assert.equal(writeScript(done, "one two", 20, true), done);
});

test("a piece is a word with the space before it, or a written character where words have no spaces", () => {
  const text = "Hola  mundo\n nuevo 今日はGPT-5を使う。 葛\u{E0100}城 ภาษาที่ أهلاً بكم 👩‍👩‍👧 x ";
  assert.equal(liveTokens(text).join(""), text);
  assert.deepEqual(liveTokens("Hola  mundo\n nuevo "), ["Hola", "  mundo", "\n nuevo", " "]);
  assert.deepEqual(liveTokens("今日はGPT-5を使う。"), ["今", "日", "は", "GPT-5", "を", "使", "う", "。"]);
  // A character keeps its variant and its vowel signs.
  assert.deepEqual(liveTokens("葛\u{E0100}城"), ["葛\u{E0100}", "城"]);
  assert.deepEqual(liveTokens("ที่นี่"), ["ที่", "นี่"]);
  assert.deepEqual(liveTokens("أهلاً بكم"), ["أهلاً", " بكم"]);
  assert.deepEqual(liveTokens(""), []);
});

test("in Japanese a new character is what comes in; in Arabic a new word is", () => {
  const japanese = heard(["会議を", 0]);
  const more = writeScript(japanese, "会議を木曜日", 100);
  assert.deepEqual(texts(more), ["会", "議", "を", "木", "曜", "日"]);
  assert.deepEqual(more.pieces.slice(0, 3), japanese.pieces);
  const arabic = heard(["انقل المراجعة", 0]);
  const next = writeScript(arabic, "انقل المراجعة إلى الخميس", 100);
  assert.deepEqual(texts(next), ["انقل", " المراجعة", " إلى", " الخميس"]);
  assert.deepEqual(next.pieces.slice(0, 2), arabic.pieces);
});

test("a cut never falls inside a written character", () => {
  assert.equal(sharedStart(" casa", " coche"), 2);
  assert.equal(sharedStart(" casa", " perro"), 0);
  assert.equal(sharedStart("niñ", "niño"), 3);
  assert.equal(sharedStart("👩‍👩‍👧x", "👩‍👩‍👦x"), 0);
  assert.equal(sharedStart("e", "e\u0301"), 0);
  assert.deepEqual(texts(writeScript(heard(["cafe", 0]), "cafe\u0301", 40)), ["caf", "e\u0301"]);
});

test("the words that stay are the most that can without changing places, and a page of changes is not compared", () => {
  assert.deepEqual(matchWords(["a", "b", "c"], ["a", "x", "c"]), [0, -1, 2]);
  assert.deepEqual(matchWords(["a", "b", "c", "d"], ["c", "a", "b", "d"]), [-1, 0, 1, 3]);
  assert.deepEqual(matchWords([], ["a"]), [-1]);
  const page = (mark: string) => ["start", ...Array.from({ length: 600 }, (_, at) => (at % 2 ? `${mark}${at}` : `same${at}`)), "end"];
  const mates = matchWords(page("old"), page("new"));
  assert.equal(mates[0], 0);
  assert.equal(mates.at(-1), 601);
  assert.equal(mates.filter((mate) => mate < 0).length, 599);
});

test("a long text does not become an element for each word", () => {
  let text = "";
  let script = wholeScript("");
  let most = 0;
  for (let word = 0; word < 5000; word += 1) {
    text += `${word ? " " : ""}word${word % 997}`;
    script = writeScript(script, text, word * 100);
    most = Math.max(most, script.pieces.length);
  }
  assert.equal(says(script), text);
  assert.ok(most < 256, `${most} pieces`);
  const pasted = writeScript(wholeScript(""), text, 0);
  assert.equal(says(pasted), text);
  assert.equal(pasted.pieces.length, 64);
  // A word corrected far back is found inside the stretch it belongs to.
  const corrected = writeScript(script, text.replace("word40 ", "other "), 1e6);
  assert.equal(says(corrected), text.replace("word40 ", "other "));
  assert.equal(corrected.pieces.filter((piece) => piece.delay !== null).length, 1);
});

const inks = (script: LiveScript) => script.pieces.map(({ text, ink }) => [text, ink]);

test("a word that can still be corrected is a draft, and settles in its own element", () => {
  const first = writeScript(wholeScript(""), "Move the review", 0, false, 0);
  assert.deepEqual(inks(first), [["Move", "draft"], [" the", "draft"], [" review", "draft"]]);
  const second = writeScript(first, "Move the review to", 100, false, "Move the".length);
  assert.deepEqual(inks(second), [["Move", "settled"], [" the", "settled"], [" review", "draft"], [" to", "draft"]]);
  assert.deepEqual(second.pieces.slice(0, 3).map((piece) => piece.id), first.pieces.map((piece) => piece.id));
  // Only what is settled changed: the time between versions is not what it measures.
  const third = writeScript(second, "Move the review to", 5000, false, "Move the review to".length);
  assert.deepEqual([third.gap, third.heard, third.pieces.map((piece) => piece.ink)], [second.gap, second.heard, ["settled", "settled", "settled", "settled"]]);
  assert.equal(writeScript(third, "Move the review to", 5100, false, "Move the review to".length), third);
  // The last version settles all of it, and a host that says nothing about it has no drafts.
  assert.deepEqual(writeScript(second, "Move the review to", 200, true, 0).pieces.map((piece) => piece.ink), ["settled", "settled", "settled", "settled"]);
  assert.ok(heard(["Move the", 0], ["Move the review", 100]).pieces.every((piece) => piece.ink === undefined));
});

test("a word has one ink: it is a draft until all of it is settled, and the space before it goes with it", () => {
  const draftOf = (text: string, settled: number) => wholeScript(text, settled).pieces.filter((piece) => piece.ink === "draft").map((piece) => piece.text).join("");
  assert.equal(draftOf("Move the review", "Move the re".length), " review");
  assert.equal(draftOf("Move the review", "Move the ".length), " review");
  assert.equal(draftOf("Move the review", "Move the".length), " review");
  assert.equal(draftOf("Move the review", 2), "Move the review");
  assert.equal(draftOf("Move the review", 99), "");
  assert.equal(draftOf("Move the review", -1), "Move the review");
  // Where words have no spaces it is each written character, and never the half of one.
  assert.equal(draftOf("会議を木曜日", 3), "木曜日");
  assert.equal(draftOf("会議をGPT-5に", 5), "GPT-5に");
  assert.equal(draftOf("ภาษาที่", 5), "ที่");
  assert.equal(draftOf("انقل المراجعة", 7), " المراجعة");
  assert.equal(draftOf("cafe\u0301 solo", 4), "cafe\u0301 solo");
  // Two pieces of one word change together.
  const cut = writeScript(writeScript(wholeScript(""), "hablan", 0, false, 0), "hablando claro", 60, false, "hablan".length);
  assert.deepEqual(inks(cut), [["hablan", "draft"], ["do", "draft"], [" claro", "draft"]]);
});

test("a long draft is folded too, and what settles inside a fold is cut from it", () => {
  const words = Array.from({ length: 400 }, (_, at) => `word${at}`);
  let script = wholeScript("");
  let most = 0;
  let settled = 0;
  for (let count = 1; count <= words.length; count += 1) {
    const text = words.slice(0, count).join(" ");
    // Two words settle at first and nothing more for a long time; then all of it but the last ten.
    if (count === 20) settled = words.slice(0, 2).join(" ").length;
    if (count > 300) settled = words.slice(0, count - 10).join(" ").length;
    script = writeScript(script, text, count * 200, false, settled);
    most = Math.max(most, script.pieces.length);
    assert.equal(says(script), text);
    assert.equal(script.pieces.filter((piece) => piece.ink === "draft").map((piece) => piece.text).join(""), text.slice(settled), `${count} words`);
  }
  assert.ok(most < 160, `${most} pieces`);
});

test("4,000 random edits always say the text, with every element its own", () => {
  let seed = 7;
  const roll = (sides: number) => (seed = (seed * 1_103_515_245 + 12_345) & 0x7fffffff) % sides;
  const vocabulary = ["uno", "dos", "tresillo", "tres", "cuatro", "cinco", "un", "今日は", "المراجعة", "👩‍👩‍👧"];
  let script = wholeScript("");
  let words: string[] = [];
  for (let edit = 0, now = 0; edit < 4000; edit += 1) {
    now += roll(500);
    const kind = roll(6);
    if (kind < 3) words.push(vocabulary[roll(vocabulary.length)]!);
    else if (kind === 3) words.splice(roll(words.length + 1), 1);
    else if (kind === 4) words.splice(roll(words.length + 1), 1, vocabulary[roll(vocabulary.length)]!);
    else if (words.length) words.push(words.pop()!.slice(0, 1 + roll(6)));
    if (words.length > 30) words = words.slice(-10);
    const text = words.join(" ");
    const kept = new Map(script.pieces.map((piece) => [piece.id, piece]));
    const settled = roll(3) === 0 ? undefined : roll(text.length + 1);
    const whole = roll(12) === 0;
    script = writeScript(script, text, now, whole, settled);
    assert.equal(says(script), text, `edit ${edit}`);
    // The draft is the end of the text: what is not settled, and the start of the word that is settled in part.
    const draft = script.pieces.filter((piece) => piece.ink === "draft").map((piece) => piece.text).join("");
    const first = script.pieces.findIndex((piece) => piece.ink === "draft");
    assert.ok(first < 0 || script.pieces.slice(first).every((piece) => piece.ink === "draft"), `edit ${edit}: a settled word after a draft`);
    assert.ok(whole || settled === undefined ? draft === "" : draft.length >= text.slice(settled).trimStart().length, `edit ${edit}: ${draft}`);
    assert.equal(new Set(script.pieces.map((piece) => piece.id)).size, script.pieces.length, `edit ${edit}`);
    for (const { id, delay, text: piece } of script.pieces) {
      assert.ok(piece.length > 0 && (delay === null || delay <= LIVE_HOLD_MS), `edit ${edit}: ${piece} waits ${delay}`);
      // An element that stays only ever loses its fade: a new one would play it again.
      if (kept.has(id)) assert.ok(delay === null || delay === kept.get(id)!.delay, `edit ${edit}: ${piece} fades twice`);
    }
  }
});

test("the words are plain inline text: nothing isolates them, and the fade is the one the script counts", () => {
  assert.deepEqual(declared(styles, ".fui-live-word", moving), { animation: `fui-live-word ${LIVE_FADE_MS}ms linear backwards` });
  assert.deepEqual(declared(styles, ".fui-live-word"), {});
  assert.equal(renderToStaticMarkup(<LiveText lang="en" text="Move the review" />), '<span data-slot="live-text" lang="en"><span>Move the review</span></span>');
  assert.equal(renderToStaticMarkup(<LiveText text="" />), '<span data-slot="live-text"></span>');
  assert.equal(
    renderToStaticMarkup(<LiveText settled={8} text="Move the review" />),
    '<span data-slot="live-text"><span>Move the</span><span class="fui-live-draft"> review</span></span>',
  );
  assert.equal(renderToStaticMarkup(<LiveText done settled={8} text="Move the review" />), '<span data-slot="live-text"><span>Move the review</span></span>');
});

test("a draft is quieter and settles where it stands: only its ink changes, at once under reduced motion, and forced colours underline it", () => {
  assert.deepEqual(declared(styles, ".fui-live-draft"), { color: "var(--muted-foreground)" });
  assert.deepEqual(declared(styles, ".fui-live-draft", moving), { transition: "color var(--fui-duration) var(--fui-ease)" });
  assert.deepEqual(declared(styles, ".fui-live-settled", moving), { transition: "color var(--fui-duration) var(--fui-ease)" });
  assert.deepEqual(declared(styles, ".fui-live-settled"), {});
  assert.deepEqual(declared(styles, ".fui-live-draft", forced), { "text-decoration": "underline dotted", "text-underline-offset": "3px" });
});

// ---------------------------------------------------------------- the spring

test("the spring goes to its target without passing it and stops there", () => {
  for (const [from, to] of [[48, 344], [344, 48]] as const) {
    const frames = springFrames({ from, to, velocity: 0 });
    assert.equal(frames[0], from);
    assert.equal(frames.at(-1), to);
    for (let at = 1; at < frames.length; at += 1) assert.ok((frames[at]! - frames[at - 1]!) * Math.sign(to - from) >= 0, `it turns back at ${at}`);
    const ms = frames.length * SPRING_FRAME_MS;
    assert.ok(ms > 200 && ms < 420, `${ms} ms`);
  }
});

test("a new target takes the speed the last one had, unless it would carry it past", () => {
  const first = { from: 48, to: 300, velocity: 0 };
  const mid = springAt(first, 60);
  const next = springTo(first, 60, 400);
  assert.deepEqual([next.from, next.to, next.velocity], [mid.value, 400, mid.velocity]);
  assert.ok(springFrames(next).every((width) => width <= 400));
  // A target behind it: it slows down and comes back, without a jump. One a hair ahead of it: it does not go over.
  const back = springFrames(springTo(first, 60, 100));
  assert.ok(back[1]! > back[0]! && back.every((width) => width >= 100));
  assert.ok(springFrames(springTo(first, 60, mid.value + 2)).every((width) => width <= mid.value + 2));
});

// ---------------------------------------------------------------- the bars and the pill

test("the meter: five bars that say nothing, and only one that listens draws its level", () => {
  const html = renderToStaticMarkup(<SignalMeter className="mine" level={0.6} state="listening" />);
  assert.match(html, /^<span aria-hidden="true" data-skeleton="block" data-slot="signal-meter" class="fui-signal-meter mine" data-state="listening">/);
  assert.equal(html.match(/<i style="--fui-signal:0\.\d+"><\/i>/g)!.length, 5);
  assert.match(renderToStaticMarkup(<SignalMeter />), /data-state="idle"><i><\/i>/);
  // A signal writes on the bars itself. In any other state they are the stylesheet's, however loud the last word was.
  const others = [{ level: createSignal(0.6), state: "listening" }, ...(["idle", "working", "failed"] as const).map((state) => ({ level: 0.6, state }))] as const;
  for (const props of others) assert.match(renderToStaticMarkup(<SignalMeter {...props} />), /(<i><\/i>){5}/, props.state);
});

test("the meter moves only by its scale: a voice, a wave, a line that is cut, and still when motion is not wanted", () => {
  const box = declared(styles, ".fui-signal-meter");
  assert.deepEqual([box["inline-size"], box["block-size"], box.color], ["1.25rem", "1.25rem", "var(--fui-light-1)"]);
  assert.equal(declared(styles, '.fui-signal-meter[data-state="idle"]').color, "var(--muted-foreground)");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="failed"]').color, "var(--fui-danger-ink)");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="failed"] > :nth-child(3)').visibility, "hidden");
  // The wave goes from 0.10 to 0.72 of the way from rest to full, each bar a sixth of a turn after the one before it. Its place is in its
  // curve and not in a delay, so that the five end a turn together: the end of a turn is what wakes the page.
  const wave = family("ui", "sound").match(/@keyframes fui-signal-wave \{[\s\S]*?\n {4}\}/)![0];
  assert.deepEqual([...wave.matchAll(/^\s*([\w-]+): 1\.15 ([\d.]+)/gm)].map(([, moved, height]) => [moved, Math.round(((Number(height) - 0.215) / 0.785) * 100) / 100]), [["scale", 0.1], ["scale", 0.72]]);
  for (const bar of [1, 2, 3, 4, 5]) {
    const own = declared(styles, `.fui-signal-meter[data-state="working"] > ${bar === 1 ? "i" : `:nth-child(${bar})`}`, moving);
    assert.equal(own.animation?.replace(/linear\(.*?\)/, "wave"), bar === 1 ? "fui-signal-wave 838ms wave infinite" : undefined);
    assert.equal(own["animation-delay"], undefined);
    const points = /linear\((.*?)\)/.exec(own.animation ?? own["animation-timing-function"]!)![1]!.split(", ").map(Number);
    assert.equal(points.length, 13);
    for (const [at, point] of points.entries()) assert.ok(Math.abs(point - ((1 + Math.sin((at - 3 + 2 * (5 - bar)) * (Math.PI / 6))) / 2) ** 2) < 0.001, `bar ${bar}, point ${at}`);
  }
  assert.equal(declared(styles, '.fui-signal-meter[data-state="working"] > i')["--fui-signal"], "0.35");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="listening"] > i', "(prefers-reduced-motion: reduce)")["--fui-signal"], "0.35");
  assert.equal(declared(styles, ".fui-signal-meter > i", forced).background, "CanvasText");
  assert.equal(declared(styles, '.fui-signal-meter[data-state="listening"] > i', forced).background, "Highlight");
});

test("the pill: one sign for each state, the state in words, and nothing in it to focus", () => {
  const pill = (props: Partial<Parameters<typeof LivePill>[0]> = {}) => renderToStaticMarkup(<LivePill label="Listening" state="listening" {...props} />);
  const line = (html: string) => html.match(/fui-live-pill-line"[^>]*>(.*?)<\/span><\/span><span (?:aria-hidden|class="fui-(?:live-pill-action|sr-only)")/)![1]!;
  const listening = pill({ level: 1, text: "Move the review" });
  assert.match(listening, /^<div data-slot="live-pill" class="fui-live-pill" data-state="listening">/);
  // While a view loads there is no voice in it, so no light.
  assert.match(listening, /<span aria-hidden="true" class="fui-live-pill-light" data-skeleton="hide" style="opacity:1"><\/span>/);
  assert.match(pill(), /class="fui-live-pill-light"[^>]*style="opacity:0\.3"/);
  assert.match(listening, /data-slot="signal-meter"[^>]*data-state="listening"/);
  assert.match(line(listening), /Move the review/);
  assert.doesNotMatch(listening, /fui-working-light|<button|tabindex/);
  // Nothing heard yet: the bars alone.
  assert.match(pill(), /class="fui-live-pill-line" data-empty=""/);

  const working = pill({ label: "Transcribing", state: "working" });
  assert.match(working, /fui-working-light/);
  assert.match(line(working), /<span aria-hidden="true">Transcribing<\/span>/);
  assert.doesNotMatch(working, /fui-live-pill-light"/);
  assert.match(line(pill({ label: "Transcribing", state: "working", text: "Move the review" })), /Move the review/);
  const failed = pill({ label: "The microphone is blocked", state: "failed", text: "Move" });
  assert.match(failed, /fui-working-light"[^>]*data-state="failed"|data-state="failed"[^>]*fui-working-light"/);
  assert.match(line(failed), /The microphone is blocked/);
  assert.deepEqual([listening, working, failed].map((html) => /class="fui-live-pill-words" data-said=""/.test(html)), [false, true, true]);
  const done = pill({ label: "Done", state: "done", text: "Move the review." });
  assert.match(done, /data-slot="signal-meter"[^>]*data-state="idle"/);
  assert.doesNotMatch(done, /light/);

  // The region comes empty and is filled once it is on the page, or its first words would not be read.
  assert.match(listening, /<span class="fui-sr-only" role="status"><\/span><\/div>$/);
  const placed = pill({ action: <IconButton label="Stop">x</IconButton>, className: "mine", id: "voice", style: { insetBlockEnd: 16 } });
  assert.match(placed, /id="voice"/);
  assert.match(placed, /style="inset-block-end:16px"/);
  assert.match(placed, /class="fui-live-pill mine"/);
  assert.match(placed, /<span class="fui-live-pill-action"><button/);
});

test("the light keeps its whole ring in every engine, on a plate that clips too, and adds no room to scroll to", () => {
  assert.equal(declared(styles, ".fui-card > .fui-working-light")["--fui-light-inset"], "0px");
  const light = declared(styles, ".fui-working-light");
  // Clipped anywhere but at its border box the ring is gone, and Safari has no such clip.
  assert.deepEqual([light.contain, light.overflow], ["layout", undefined]);
  const clipped = declared(styles, ".fui-working-light", "(overflow-clip-margin: border-box)");
  assert.deepEqual([clipped.overflow, clipped["overflow-clip-margin"]], ["clip", "border-box"]);
});

test("the pill keeps one height, floats, and gives its key the round end", () => {
  const plate = declared(styles, ".fui-live-pill");
  assert.deepEqual([plate["block-size"], plate["border-radius"], plate.background], ["2.375rem", "var(--fui-radius-full)", "var(--fui-overlay-surface)"]);
  assert.match(plate["box-shadow"]!, /^inset 0 0 0 1px var\(--fui-overlay-border\), var\(--fui-overlay-shadow\)$/);
  assert.deepEqual([plate["font-size"], plate["font-weight"]], ["var(--fui-text-sm)", "var(--fui-weight-medium)"]);
  assert.equal(declared(styles, ".fui-live-pill-words")["max-inline-size"], "18.5rem");
  const key = declared(styles, ".fui-live-pill-action > .fui-button");
  assert.deepEqual([key["min-inline-size"], key["min-block-size"], key["border-radius"]], ["2rem", "2rem", "var(--fui-radius-full)"]);
  // From inside its hairline: 30 px and 7 on each side are 44.
  assert.equal(declared(styles, ".fui-live-pill-action > .fui-button::after", "(pointer: coarse)").inset, "-0.4375rem");
  assert.equal(declared(styles, ".fui-live-pill", forced).outline, "1px solid CanvasText");
  assert.equal(declared(styles, ".fui-live-pill-light", forced).display, "none");
  for (const turned of [".fui-live-pill-words:dir(rtl)", ".fui-live-pill-words:dir(rtl) ~ .fui-live-pill-light"]) assert.equal(declared(styles, turned)["--fui-live-way"], "to left");
  // A sentence that says the state leaves by its end, and it reads its own way too.
  assert.deepEqual([".fui-live-pill-words[data-said]", ".fui-live-pill-words[data-said]:dir(rtl)"].map((words) => declared(styles, words)["--fui-live-way"]), ["to left", "to right"]);
  // A skeleton draws its lines whole.
  assert.equal(declared(styles, "[data-fui-loading] .fui-live-pill-words")["mask-image"], "none");
});
