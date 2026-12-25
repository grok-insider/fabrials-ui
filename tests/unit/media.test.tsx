import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AspectRatio,
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  bufferedEnd,
  formatClock,
  formatDuration,
  Image,
  keyAction,
  MediaGrid,
  stepSpeed,
} from "@fabrials/ui";

test("player logic: clocks, spoken times, buffered ranges, speeds and the keys people know", () => {
  assert.equal(formatClock(65), "1:05");
  assert.equal(formatClock(3725), "1:02:05");
  assert.equal(formatClock(Number.NaN), "0:00");
  assert.equal(formatDuration(65_000, { style: "spoken" }), "1 minute 5 seconds");
  assert.equal(formatDuration(0, { style: "spoken" }), "0 seconds");
  const ranges = { length: 2, start: (i: number) => [0, 30][i]!, end: (i: number) => [10, 50][i]! };
  assert.equal(bufferedEnd(ranges, 35), 50);
  assert.equal(bufferedEnd(ranges, 5), 10);
  assert.equal(stepSpeed(1, 1), 1.25);
  assert.equal(stepSpeed(2, 1), 2);
  assert.equal(stepSpeed(0.5, -1), 0.5);
  assert.deepEqual(keyAction(" "), { type: "toggle" });
  assert.deepEqual(keyAction("j"), { type: "seek", by: -10 });
  assert.deepEqual(keyAction("ArrowRight"), { type: "seek", by: 5 });
  assert.deepEqual(keyAction("7"), { type: "seekTo", percent: 70 });
  assert.equal(keyAction("f", { audio: true }), null);
  assert.equal(keyAction("x"), null);
});

test("avatars: a group folds the rest into a named count; a badge with a label is an image of its status", () => {
  const group = renderToStaticMarkup(
    <AvatarGroup max={2}>
      {["A", "B", "C", "D"].map((name) => (
        <Avatar key={name}>
          <AvatarFallback>{name}</AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>,
  );
  assert.equal(group.match(/data-slot="avatar"/g)?.length, 2);
  assert.match(group, /class="fui-avatar fui-avatar-group-count" aria-label="2 more" role="img"><bdi>\+2<\/bdi></);
  const badge = renderToStaticMarkup(<AvatarBadge tone="danger" label="Busy" />);
  assert.match(badge, /data-tone="danger" class="fui-avatar-badge" role="img" aria-label="Busy"/);
  assert.match(renderToStaticMarkup(<AvatarBadge />), /aria-hidden="true"/);
});

test("a frame waiting for its picture draws no img, so a browser never shows its broken-image mark", () => {
  const waiting = renderToStaticMarkup(<Image alt="A pier" ratio="4 / 3" />);
  assert.match(waiting, /data-state="loading"/);
  assert.doesNotMatch(waiting, /<img/);
  assert.doesNotMatch(renderToStaticMarkup(<Image alt="A pier" ratio="4 / 3" src="" />), /<img/);
  assert.match(renderToStaticMarkup(<Image alt="A pier" ratio="4 / 3" src="a.png" />), /<img [^>]*src="a\.png"/);
});

test("frames keep their shape: an aspect ratio, an image ratio from its size, a figure only with a caption", () => {
  assert.match(renderToStaticMarkup(<AspectRatio ratio={16 / 9} />), /--fui-aspect-ratio:1\.7777/);
  const plain = renderToStaticMarkup(<Image src="a.png" alt="A pier" width={1200} height={800} />);
  assert.match(plain, /^<div data-slot="image" data-state="loading" data-fit="cover"/);
  assert.match(plain, /--fui-aspect-ratio:1200 \/ 800/);
  assert.match(plain, /loading="lazy"/);
  const figure = renderToStaticMarkup(<Image src="a.png" alt="A pier" ratio="4 / 3" fit="contain" caption="The east pier." />);
  assert.match(figure, /^<figure/);
  assert.match(figure, /<figcaption class="fui-image-caption">The east pier\.<\/figcaption>/);
});

test("a mosaic draws up to four tiles; past that the last says how many more, named for the button", () => {
  const items = Array.from({ length: 6 }, (_, index) => ({ src: `p${index}.png`, alt: `Photo ${index + 1}` }));
  const html = renderToStaticMarkup(<MediaGrid items={items} onOpen={() => undefined} />);
  assert.match(html, /data-count="4"/);
  assert.equal(html.match(/<button/g)?.length, 4);
  assert.match(html, /aria-label="Photo 4 \(4 of 6\), 2 more"/);
  assert.match(html, /class="fui-media-grid-more" dir="ltr" aria-hidden="true">\+2</);
  const still = renderToStaticMarkup(<MediaGrid items={items.slice(0, 2)} />);
  assert.doesNotMatch(still, /<button/);
  assert.match(still, /alt="Photo 1"/);
});
