// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { AnnotationList, CodeLines, CodeTabs, CopyButton, LanguageIcon, MarkedText, StepControls, useStepPlayer } from "@fabrials/ui";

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

test("a key that copies keeps its name, shows what came of it, and says when the clipboard refuses", async () => {
  const user = userEvent.setup();
  const write = vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied")).mockResolvedValue();
  const [onCopy, onCopyError] = [vi.fn(), vi.fn()];
  const { container, getByRole } = render(<CopyButton label="Copy the reference" onCopy={onCopy} onCopyError={onCopyError} value="harbour-000412" />);
  const key = getByRole("button", { name: "Copy the reference" });
  const said = () => container.querySelector("[aria-live]")!.textContent;
  expect(said()).toBe("");
  await user.click(key);
  expect(said()).toBe("Could not copy");
  expect(key.title).toBe("Could not copy");
  expect(key.querySelector(".lucide-octagon-x")).toBeTruthy();
  expect(onCopyError).toHaveBeenCalledOnce();
  await user.click(key);
  expect(said()).toBe("Copied");
  expect(key.querySelector(".lucide-check")).toBeTruthy();
  expect(onCopy).toHaveBeenCalledWith("harbour-000412");
  expect(write).toHaveBeenCalledTimes(2);
  // The name is one thing and the news another: a voice that looks for the key finds it by the same words.
  expect(getByRole("button", { name: "Copy the reference" })).toBe(key);
  // A button hides from a reader what is inside it, so the news stands beside it.
  expect(key.querySelector("[aria-live]")).toBeNull();
});

test("the tick of a copy is of the sample that was copied, and goes when another tab is shown", async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  const samples = ["npm", "bun"].map((name) => ({ value: name, label: name, code: `${name} add dates` }));
  const { getByRole } = render(<CodeTabs items={samples} />);
  const glyph = () => getByRole("button", { name: "Copy code" }).querySelector("svg")!.classList;
  await user.click(getByRole("button", { name: "Copy code" }));
  expect(glyph()).toContain("lucide-check");
  await user.click(getByRole("tab", { name: "bun" }));
  expect(glyph()).toContain("lucide-copy");
});

test("a host that holds the step and refuses the next one is asked for that one again", () => {
  const asked: number[] = [];
  const Held = () => <StepControls {...useStepPlayer({ count: 5, index: 0, onIndexChange: (index) => void asked.push(index) })} />;
  const { getByRole } = render(<Held />);
  for (let press = 0; press < 4; press += 1) fireEvent.click(getByRole("button", { name: "Next step" }));
  expect(asked).toEqual([1, 1, 1, 1]);
});
