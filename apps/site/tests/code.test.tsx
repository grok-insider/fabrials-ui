// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { AnnotationList, CodeLines, LanguageIcon, MarkedText } from "@fabrials/ui";

/** How many memoized pieces React drew in its last commit. It marks each for its developer tools, which is where this listens. */
const drawn = vi.hoisted(() => {
  type Fiber = { tag: number; flags: number; alternate: Fiber | null; child: Fiber | null; sibling: Fiber | null };
  const MEMO = 14;
  const PERFORMED_WORK = 1;
  const isDrawn = (fiber: Fiber) => !fiber.alternate || (fiber.flags & PERFORMED_WORK) > 0;
  const count = (fiber: Fiber | null): number => (fiber ? (fiber.tag === MEMO ? Number(isDrawn(fiber)) : count(fiber.child)) + count(fiber.sibling) : 0);
  const found = { last: 0 };
  Object.assign(globalThis, {
    __REACT_DEVTOOLS_GLOBAL_HOOK__: {
      supportsFiber: true,
      checkDCE() {},
      inject: () => 1,
      onCommitFiberUnmount() {},
      onCommitFiberRoot: (_: number, root: { current: Fiber }) => void (found.last = count(root.current)),
    },
  });
  return found;
});

afterEach(cleanup);

const lines = ["const total = 3;", "// a note", "send(total);"];

test("while code is written, only the lines that changed are drawn again", () => {
  const { rerender } = render(<CodeLines code={lines.join("\n")} highlightWords={["total"]} language="ts" />);
  expect(drawn.last).toBe(3);
  // A new line, and the one before it, which is no longer the last and gets its break.
  rerender(<CodeLines code={[...lines, "do"].join("\n")} highlightWords={["total"]} language="ts" />);
  expect(drawn.last).toBe(2);
  rerender(<CodeLines code={[...lines, "done();"].join("\n")} highlightWords={["total"]} language="ts" />);
  expect(drawn.last).toBe(1);
  // The same words in a new array are the same words.
  rerender(<CodeLines addedLines={[1]} code={[...lines, "done();"].join("\n")} highlightWords={["total"]} language="ts" />);
  expect(drawn.last).toBe(1);
  // A comment that opens on the second line changes that one and what is under it.
  rerender(<CodeLines addedLines={[1]} code={[lines[0], "/* a note", lines[2], "done();"].join("\n")} highlightWords={["total"]} language="ts" />);
  expect(drawn.last).toBe(3);
});

test("a logo that does not come with every panel is fetched, the glyph of a file in its place until it arrives", async () => {
  const { container } = render(<LanguageIcon className="mine" language="swift" />);
  const icon = () => container.querySelector("svg.fui-language-icon.mine")!;
  expect(icon().classList).toContain("lucide-file-code-corner");
  await waitFor(() => expect(icon().getAttribute("data-language")).toBe("swift"));
  expect(container.querySelectorAll("svg")).toHaveLength(1);
});

test("a press on a mark goes to its note, and one with a modifier is the browser's", () => {
  const { container } = render(
    <>
      <MarkedText ranges={[{ start: 0, end: 2, id: "tense" }]} text="go home" />
      <AnnotationList items={[{ id: "tense", after: "went" }]} />
    </>,
  );
  const mark = container.querySelector(".fui-mark")!;
  expect(fireEvent.click(mark, { ctrlKey: true })).toBe(true);
  expect(document.activeElement).toBe(document.body);
  expect(fireEvent.click(mark)).toBe(false);
  expect(document.activeElement).toBe(container.querySelector("li"));
});
