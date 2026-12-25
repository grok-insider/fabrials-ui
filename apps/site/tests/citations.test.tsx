// @vitest-environment jsdom
import { Profiler, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CitationChip, CitationProvider, SourceCard, useLinkPreview, type LinkPreviewLoader } from "@fabrials/ai-ui";

afterEach(cleanup);

const NUMBERS = Array.from({ length: 40 }, (_, index) => index + 1);
const address = (n: number) => `https://notes.example/${n}`;

test("pointing at a number draws its chip and its source again, and nothing else", () => {
  const drawn: string[] = [];
  const counted = (id: string, piece: ReactNode) => (
    <Profiler id={id} key={id} onRender={() => void drawn.push(id)}>
      {piece}
    </Profiler>
  );
  render(
    <CitationProvider sources={NUMBERS.map((number) => ({ url: address(number) }))}>
      {NUMBERS.map((n) => counted(`chip ${n}`, <CitationChip href={address(n)} number={n} />))}
      {NUMBERS.map((n) => counted(`source ${n}`, <SourceCard number={n} url={address(n)} />))}
    </CitationProvider>,
  );
  const chip = document.querySelector<HTMLElement>(".fui-citation-chip[data-citation='3']")!;
  const source = document.querySelector<HTMLElement>(".fui-source-card[data-citation='3']")!;
  drawn.length = 0;
  fireEvent.mouseEnter(chip);
  expect([...new Set(drawn)].sort()).toEqual(["chip 3", "source 3"]);
  expect([chip.dataset.active, source.dataset.active]).toEqual(["true", "true"]);
  drawn.length = 0;
  fireEvent.mouseLeave(chip);
  expect([...new Set(drawn)].sort()).toEqual(["chip 3", "source 3"]);
  expect([chip.dataset.active, source.dataset.active]).toEqual([undefined, undefined]);
  fireEvent.focus(source);
  expect(chip.dataset.active).toBe("true");
});

function Card({ loader, url }: { loader: LinkPreviewLoader; url: string }) {
  const { preview, loading } = useLinkPreview(url, loader);
  return <li>{loading ? "loading" : (preview?.title ?? "none")}</li>;
}

/** What the cards of these pages say, opened together and closed again. */
async function open(loader: LinkPreviewLoader, ...pages: number[]) {
  const { unmount } = render(pages.map((n) => <Card key={n} loader={loader} url={address(n)} />));
  await waitFor(() => expect(screen.queryAllByText("loading")).toHaveLength(0));
  const said = screen.getAllByRole("listitem").map((card) => card.textContent);
  unmount();
  return said;
}

test("a preview is asked for once, a page without one too, and a failure again the next time", async () => {
  const answers = [Promise.reject(new Error("offline")), Promise.resolve({ title: "Tides" })];
  const loader = vi.fn<LinkPreviewLoader>(() => answers.shift()!);
  expect(await open(loader, 1)).toEqual(["none"]);
  expect(await open(loader, 1)).toEqual(["Tides"]);
  expect(await open(loader, 1)).toEqual(["Tides"]);
  expect(loader).toHaveBeenCalledTimes(2);

  const broken = vi.fn<LinkPreviewLoader>(() => {
    throw new Error("offline");
  });
  expect(await open(broken, 1), "one that throws before it returns a promise fails as the others").toEqual(["none"]);

  const none = vi.fn<LinkPreviewLoader>(() => Promise.resolve(null));
  expect(await open(none, 1), "each loader keeps its own answers").toEqual(["none"]);
  await open(none, 1);
  expect(none).toHaveBeenCalledTimes(1);
});

test("a loader keeps the last 200 previews", async () => {
  const loader = vi.fn<LinkPreviewLoader>((url) => Promise.resolve({ title: url }));
  await open(loader, ...Array.from({ length: 201 }, (_, index) => index + 1));
  expect(loader).toHaveBeenCalledTimes(201);
  await open(loader, 2, 201);
  expect(loader).toHaveBeenCalledTimes(201);
  await open(loader, 1);
  expect(loader).toHaveBeenCalledTimes(202);
});
