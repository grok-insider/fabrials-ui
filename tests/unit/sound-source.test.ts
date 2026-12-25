import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { claimSound, silenceAll } from "../../packages/ui/src/sound-bus";
import { createSoundSource } from "../../packages/ui/src/sound-source";

/** The one element of a source, played by hand. */
class Element {
  static last: Element;
  /** What the browser answers to `play()`. */
  static start = async (_: Element) => {};
  onended?: () => void;
  onerror?: () => void;
  error?: Error;
  src = "";
  paused = true;
  constructor() {
    Element.last = this;
  }
  async play() {
    await Element.start(this);
    this.paused = false;
  }
  pause() {
    this.paused = true;
  }
}

const browser = { Audio: globalThis.Audio, make: URL.createObjectURL, revoke: URL.revokeObjectURL };
let revoked: string[] = [];

beforeEach(() => {
  let made = 0;
  revoked = [];
  Element.start = async () => {};
  globalThis.Audio = Element as never;
  URL.createObjectURL = () => `blob:${(made += 1)}`;
  URL.revokeObjectURL = (url) => void revoked.push(url);
});

afterEach(() => {
  globalThis.Audio = browser.Audio;
  URL.createObjectURL = browser.make;
  URL.revokeObjectURL = browser.revoke;
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

test("a clip is loaded once: for two who ask for it together, and for every time it plays after that", async () => {
  const source = createSoundSource();
  const asked: string[] = [];
  const load = (key: string) => source.load(key, async () => (asked.push(key), new Blob()));
  await Promise.all([load("a"), load("a"), load("b")]);
  await load("a");
  assert.deepEqual(asked, ["a", "b"]);
  await source.play("a", () => {});
  assert.equal(Element.last.src, "blob:1");
  await source.play("b", () => {});
  assert.equal(Element.last.src, "blob:2");
});

test("beyond the limit the clip used longest ago goes, and only the addresses made here are revoked", async () => {
  const source = createSoundSource(2);
  const asked: string[] = [];
  const load = (key: string, clip: Blob | string = new Blob()) => source.load(key, async () => (asked.push(key), clip));
  await load("a");
  await load("host", "https://sounds.example/b.mp3");
  // Used again, it is the young one.
  await load("a");
  await load("c");
  await settled();
  assert.deepEqual(revoked, []);
  await load("d");
  await settled();
  assert.deepEqual(revoked, ["blob:1"]);
  await load("host");
  assert.deepEqual(asked, ["a", "host", "c", "d", "host"]);
  source.clear();
  await settled();
  assert.deepEqual(revoked, ["blob:1", "blob:2", "blob:3", "blob:4"]);
});

test("a load that fails or is given up leaves nothing behind, and is asked for again", async () => {
  const source = createSoundSource();
  await assert.rejects(source.load("a", async () => Promise.reject(new Error("503"))), /503/);
  let signal!: AbortSignal;
  let answer!: (clip: Blob) => void;
  const given = source.load("a", (from) => ((signal = from), new Promise((resolve) => (answer = resolve))));
  source.cancel();
  assert.equal(signal.aborted, true);
  // A loader that does not listen to the signal answers all the same: no address is made of what nobody waits for.
  answer(new Blob());
  await assert.rejects(given, { name: "AbortError" });
  await source.load("a", async () => new Blob());
  await source.play("a", () => {});
  assert.equal(Element.last.src, "blob:1");
});

test("an address that no longer plays is asked for again; a browser that would not start keeps the clip", async () => {
  const source = createSoundSource();
  let asked = 0;
  const load = () => source.load("a", async () => `https://sounds.example/${(asked += 1)}`);
  await load();
  Element.start = async () => Promise.reject(new DOMException("Press first.", "NotAllowedError"));
  await assert.rejects(source.play("a", () => {}), { name: "NotAllowedError" });
  await load();
  assert.equal(asked, 1);
  // Gone before it starts: the element says so, and the start is refused.
  Element.start = async (element) => {
    element.onerror!();
    throw new DOMException("No source.", "NotSupportedError");
  };
  await assert.rejects(source.play("a", () => assert.fail("it never started")), { name: "NotSupportedError" });
  await load();
  assert.equal(asked, 2);
});

test("a clip says once how it ended: its last note, a stop, or what broke it", async () => {
  const source = createSoundSource();
  const ends: unknown[] = [];
  const play = async () => {
    await source.load("a", async () => new Blob());
    await source.play("a", (error) => ends.push(error));
  };
  await play();
  Element.last.onended!();
  source.stop();
  assert.deepEqual(ends, [undefined]);
  await play();
  source.stop();
  assert.equal(Element.last.paused, true);
  source.stop();
  assert.deepEqual(ends, [undefined, undefined]);
  await play();
  const broken = (Element.last.error = new Error("decode"));
  Element.last.onerror!();
  source.stop();
  assert.deepEqual(ends, [undefined, undefined, broken]);
});

test("a source holds the sound of the page until it stops, or until something else takes it", () => {
  const source = createSoundSource();
  let stopped = 0;
  source.claim(() => (stopped += 1));
  source.stop();
  claimSound({}, () => {});
  assert.equal(stopped, 0);
  source.claim(() => (stopped += 1));
  let other = 0;
  claimSound({}, () => (other += 1));
  assert.equal(stopped, 1);
  // Its stop does not take the sound from who has it now.
  source.stop();
  silenceAll();
  assert.equal(other, 1);
});
