import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, avatarTint } from "../../packages/ui/src/index";
import { declared, uiStyles } from "./read-styles";

const styles = uiStyles();

test("initials pick one of five hues from themselves: the same text, the same hue, on the server and in the browser", () => {
  assert.deepEqual(["AL", "KN", "PS", "RK", "LF"].map(avatarTint), [3, 2, 1, 4, 5]);
  assert.equal(avatarTint(" al "), avatarTint("AL"));
  const counts = [0, 0, 0, 0, 0];
  for (let a = 65; a <= 90; a += 1) for (let b = 65; b <= 90; b += 1) counts[avatarTint(String.fromCharCode(a, b)) - 1]! += 1;
  assert.ok(Math.min(...counts) > 120 && Math.max(...counts) < 150, `the hues share the pairs of letters evenly: ${counts}`);
  const fallback = (element: React.ReactElement) => renderToStaticMarkup(<Avatar>{element}</Avatar>);
  assert.match(fallback(<AvatarFallback>KN</AvatarFallback>), /data-tint="2"/);
  assert.doesNotMatch(fallback(<AvatarFallback tint={false}>KN</AvatarFallback>), /data-tint/);
  assert.doesNotMatch(fallback(<AvatarFallback>{" "}</AvatarFallback>), /data-tint/);
});

test("a group sizes the avatars in it unless they have their own size, and a count of one shows the face", () => {
  const group = renderToStaticMarkup(
    <AvatarGroup size="sm">
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>KN</AvatarFallback>
      </Avatar>
    </AvatarGroup>,
  );
  assert.deepEqual([...group.matchAll(/data-slot="avatar" data-size="(\w+)"/g)].map((match) => match[1]), ["sm", "lg"]);
  assert.match(renderToStaticMarkup(<Avatar>x</Avatar>), /data-size="md"/);
  const faces = (count: number, max: number) =>
    renderToStaticMarkup(
      <AvatarGroup max={max}>
        {Array.from({ length: count }, (_, index) => (
          <Avatar key={index}>
            <AvatarFallback>{`P${index}`}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>,
    );
  assert.equal((faces(4, 3).match(/data-slot="avatar"/g) ?? []).length, 4);
  assert.doesNotMatch(faces(4, 3), /\+1/);
  assert.equal((faces(5, 3).match(/data-slot="avatar"/g) ?? []).length, 3);
  assert.match(faces(5, 3), /aria-label="2 more" role="img"><bdi>\+2<\/bdi>/);
});

test("the count of a group is as tall as its faces, whoever says their size", () => {
  const sizes = (element: React.ReactElement) => [...renderToStaticMarkup(element).matchAll(/data-slot="(avatar-group|avatar-group-count)"(?: data-size="(\w+)")?/g)].map((match) => match[2]);
  const faces = ["AL", "KN", "PS", "RK"].map((name) => <Avatar key={name} size="lg"><AvatarFallback>{name}</AvatarFallback></Avatar>);
  assert.deepEqual(sizes(<AvatarGroup max={2}>{faces}</AvatarGroup>), ["lg", "lg"]);
  assert.deepEqual(sizes(<AvatarGroup size="sm">{faces[0]}<AvatarGroupCount>+4</AvatarGroupCount></AvatarGroup>), ["sm", "sm"]);
  assert.deepEqual(sizes(<AvatarGroupCount>+4</AvatarGroupCount>), [undefined]);
});

test("a tinted fallback is painted from its hue; the ring and a badge's edge are the surface's colour, a card's inside a card", () => {
  const paint = declared(styles, ".fui-avatar-fallback[data-tint]");
  assert.equal(paint["--fui-avatar-ink"], "var(--fui-avatar-tint, var(--fui-avatar-hue))");
  assert.equal(paint.background, "color-mix(in oklab, var(--fui-avatar-ink) var(--fui-tint-edge), var(--card))");
  for (const n of [1, 2, 3, 4, 5]) assert.equal(declared(styles, `.fui-avatar-fallback[data-tint="${n}"]`)["--fui-avatar-hue"], `var(--chart-${n})`);
  assert.equal(declared(styles, ".fui-avatar-group > .fui-avatar")["box-shadow"], "0 0 0 2px var(--fui-avatar-ring, var(--background))");
  assert.equal(declared(styles, ".fui-avatar-badge").border, "2px solid var(--fui-avatar-ring, var(--background))");
  assert.equal(declared(styles, ".fui-card")["--fui-avatar-ring"], "var(--card)");
});

test("a badge of any tone is a shape in forced colours, and a count in it is words in a box", () => {
  const forced = "(forced-colors: active)";
  const dot = ".fui-avatar-badge[data-tone]";
  // One attribute, like the rules of the tones, which would win over a plain class and leave the dot the colour of the page.
  assert.deepEqual(declared(styles, dot, forced), { "border-color": "Canvas", background: "CanvasText" });
  assert.deepEqual(declared(styles, `${dot}:not(:empty)`, forced), { border: "1px solid CanvasText", background: "Canvas" });
});
