import type { CSSProperties, ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Anchor, Archive, FileAudio } from "lucide-react";
import { AspectRatio, CornerMarks, DitherBand, DitherScene, FileThumb, GridGuides, ProductLockup } from "@fabrials/ui";
import { PHOTOS } from "./media-fixtures";
import { Block, Frame, Page } from "./story-frame";

const meta = {
  title: "Tests/Brand",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-6)" };
const columns: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(18rem, 100%), 1fr))",
  alignItems: "start",
  gap: "var(--fui-space-6)",
};
const note: CSSProperties = { margin: 0, color: "var(--muted-foreground)", fontSize: "var(--fui-text-xs)" };
const plate: CSSProperties = {
  display: "grid",
  gap: "var(--fui-space-1)",
  padding: "var(--fui-space-5)",
  background: "var(--card)",
  fontSize: "var(--fui-text-sm)",
};
const box: CSSProperties = { position: "relative", isolation: "isolate", overflow: "hidden", blockSize: "14rem", borderRadius: "var(--fui-radius-plate)" };
const onCard = { background: "var(--card)", "--fui-dither-bg": "var(--card)" } as CSSProperties;

/** A thing and, under it, what it shows. */
function Shown({ says, children }: { says: string; children: ReactNode }) {
  return (
    <figure style={{ margin: 0, display: "grid", gap: "var(--fui-space-2)", minInlineSize: 0 }}>
      {children}
      <figcaption style={note}>{says}</figcaption>
    </figure>
  );
}

function Scenes() {
  return (
    <>
      <Shown says="It comes in from the right, and the text has the calm side.">
        <div style={box} data-testid="hero">
          <DitherScene />
          <p style={{ position: "relative", margin: 0, maxInlineSize: "30%", paddingBlockStart: "var(--fui-space-6)", fontSize: "var(--fui-text-lg)" }}>
            Reports from the northern harbour
          </p>
        </div>
      </Shown>
      <div style={columns}>
        <Shown says="In less room.">
          <div style={box} data-testid="still">
            <DitherScene />
          </div>
        </Shown>
        <Shown says="The same, which rolls in once.">
          <div style={box} data-testid="reveal">
            <DitherScene reveal={600} />
          </div>
        </Shown>
        <Shown says="Over nearly all of a card.">
          <div style={{ ...box, ...onCard }} data-testid="full">
            <DitherScene variant="full" />
          </div>
        </Shown>
      </div>
    </>
  );
}

function Bands() {
  return (
    <div style={columns}>
      <Shown says="On the page.">
        <DitherBand />
      </Shown>
      <Shown says="At the head of a card, from the card's own colour.">
        <div style={{ ...onCard, borderRadius: "var(--fui-radius-plate)", overflow: "hidden" }}>
          <DitherBand seed={17} style={{ "--fui-band-height": "3.25rem" } as CSSProperties} />
          <p style={{ margin: 0, padding: "var(--fui-space-4) var(--fui-space-5)", fontSize: "var(--fui-text-sm)" }}>Usage this week</p>
        </div>
      </Shown>
    </div>
  );
}

const LOCKUPS = (
  <>
    <ProductLockup product="Harbour" size="sm" />
    <ProductLockup product="Harbour" />
    <ProductLockup product="Harbour" size="lg" />
    <ProductLockup product="Harbour" size="sm" tagline="Reports by the tide" />
    <ProductLockup product="Harbour" tagline="Reports by the tide" />
    <ProductLockup product="Harbour" size="lg" tagline="Reports by the tide" />
    <ProductLockup mark={<Anchor aria-hidden size={16} />} product="Harbour" size="sm" />
    <ProductLockup mark={<Anchor aria-hidden size={24} />} product="Harbour" tagline="Reports by the tide" />
  </>
);

const THUMBS = (
  <>
    <FileThumb alt="Harbour at dusk" src={PHOTOS[0]!.src} />
    <FileThumb filename="missing.jpg" mime="image/jpeg" src="data:image/png;base64,AAAA" />
    <FileThumb filename="report.pdf" mime="application/pdf" />
    <FileThumb mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
    <FileThumb filename="tide.m4a" icon={<FileAudio />} mime="audio/mp4" />
    <FileThumb filename="backup.tar.gz" icon={<Archive />} mime="application/gzip" />
    <FileThumb filename="notes" />
    <FileThumb alt="PDF" filename="contract.pdf" size={72} />
    <FileThumb alt="Quarry lake" size={72} src={PHOTOS[2]!.src} />
    <FileThumb filename="report.pdf" size={24} />
  </>
);

function Bench() {
  return (
    <Page title="Brand" description="The storm, the marks of a drawing, the name of a product, the tile of a file and a box that keeps its shape, each at rest and beside its limits.">
      <Block title="The storm">
        <Scenes />
      </Block>
      <Block title="The band">
        <Bands />
      </Block>
      <Block title="Corner marks" description="The lines of a mark cross on the plate's outermost pixel, whether or not it has a border.">
        <div style={{ ...columns, padding: "var(--fui-space-2)" }}>
          <CornerMarks data-testid="marks-border">
            <div style={{ ...plate, border: "1px solid var(--border)" }}>
              <strong>Mail per day</strong>
              <span>A plate with a border.</span>
            </div>
          </CornerMarks>
          <CornerMarks data-testid="marks-flat">
            <div style={plate}>
              <strong>Mail per week</strong>
              <span>A plate with none.</span>
            </div>
          </CornerMarks>
        </div>
      </Block>
      <Block title="Grid guides" description="The columns of the page, from 768 px up.">
        <div style={{ ...box, "--fui-page-padding": "var(--fui-space-6)" } as CSSProperties}>
          <GridGuides />
          <p style={{ position: "relative", margin: 0, padding: "var(--fui-space-6)", fontSize: "var(--fui-text-lg)" }}>Twelve columns</p>
        </div>
      </Block>
      <Block title="Product lockup" description="Three sizes, alone, with a line under the name and with a logo; the last one has no room.">
        <div style={row} data-testid="lockups">
          {LOCKUPS}
        </div>
        <div style={{ inlineSize: "9rem" }} data-testid="lockup-narrow">
          <ProductLockup mark={<Anchor aria-hidden size={24} />} product="The northern harbour office" tagline="Reports by the tide, twice a day" />
        </div>
      </Block>
      <Block title="File thumbnail" description="A picture, one that does not load, and the type of a file by its extension or its MIME type. Under 36 px the tile is its icon.">
        <div style={{ ...row, gap: "var(--fui-space-3)" }} data-testid="thumbs">
          {THUMBS}
        </div>
      </Block>
      <Block title="Aspect ratio">
        <div style={columns}>
          <AspectRatio ratio={16 / 9}>
            <img alt={PHOTOS[0]!.alt} src={PHOTOS[0]!.src} />
          </AspectRatio>
          <AspectRatio ratio={16 / 9} data-testid="embed">
            <iframe srcDoc="<body style='margin:0;font:14px sans-serif;background:#1b2029;color:#e6e9ee;display:grid;place-items:center;height:100vh'>An embedded page</body>" title="An embedded page" />
          </AspectRatio>
          <AspectRatio ratio="3 / 1">
            <div style={{ ...plate, blockSize: "100%", boxSizing: "border-box" }}>Three to one</div>
          </AspectRatio>
        </div>
      </Block>
      <Block title="Right to left">
        <Frame dir="rtl">
          <div style={{ display: "grid", gap: "var(--fui-space-6)", padding: "var(--fui-space-2)" }}>
            <CornerMarks data-testid="marks-rtl">
              <div style={{ ...plate, background: "var(--background)", border: "1px solid var(--border)" }}>
                <strong>البريد اليومي</strong>
              </div>
            </CornerMarks>
            <div style={row}>
              <ProductLockup mark={<Anchor aria-hidden size={24} />} product="الميناء" tagline="تقارير المد والجزر" />
              <FileThumb filename="report.pdf" mime="application/pdf" />
            </div>
          </div>
        </Frame>
      </Block>
    </Page>
  );
}

export const Pieces: Story = { render: () => <Bench /> };
