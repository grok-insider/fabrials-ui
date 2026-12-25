import type { CSSProperties, ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DirectionProvider, Input, ToggleGroup, ToggleGroupItem } from "@fabrials/ui";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselLabels } from "@fabrials/ui/carousel";
import { Block, Page } from "./story-frame";

const meta = {
  title: "Tests/Carousel",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const REPORTS = ["Usage report", "Account list", "Sync log", "Invoices", "Audit trail"];
const ARABIC = ["تقرير الاستخدام", "قائمة الحسابات", "سجل المزامنة", "الفواتير"];
const ARABIC_WORDS: CarouselLabels = {
  role: "عرض شرائح",
  slideRole: "شريحة",
  previous: "الشريحة السابقة",
  next: "الشريحة التالية",
  slide: (index, count) => `${index} من ${count}`,
};

const slide: CSSProperties = {
  boxSizing: "border-box",
  display: "grid",
  gap: "var(--fui-space-2)",
  alignContent: "center",
  minBlockSize: "7rem",
  padding: "var(--fui-space-4)",
  borderRadius: "var(--fui-radius-plate)",
  background: "var(--card)",
  fontSize: "var(--fui-text-sm)",
};

function Slide({ children }: { children: ReactNode }) {
  return <div style={slide}>{children}</div>;
}

/** As wide as a carousel gets in a column of text. */
function Stage({ width = 560, children }: { width?: number; children: ReactNode }) {
  return <div style={{ inlineSize: `min(100%, ${width}px)` }}>{children}</div>;
}

function Bench() {
  return (
    <Page
      description="A row of slides, a column, the row in a right-to-left page, several slides at a time, and slides that hold a field and a group. The arrows of the axis move a slide while the region or one of its keys has focus; keys pressed inside a slide stay there."
      title="Carousel"
    >
      <Block title="A row" description="Left and Right, Home and End. Previous is off on the first slide and Next on the last.">
        <Stage>
          <Carousel aria-label="Reports">
            <CarouselContent>
              {REPORTS.map((name) => (
                <CarouselItem key={name}>
                  <Slide>{name}</Slide>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </Stage>
      </Block>
      <Block title="A column" description="Up and Down. The keys stand above and below.">
        <Stage width={288}>
          <Carousel aria-label="Release notes" orientation="vertical">
            <CarouselContent style={{ blockSize: "8rem" }}>
              {["0.12", "0.11", "0.10", "0.9"].map((version) => (
                <CarouselItem key={version}>
                  <Slide>Release {version}</Slide>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </Stage>
      </Block>
      <Block title="Right to left" description="The first slide is at the right, the keys change sides and their chevrons turn; Left goes on and Right goes back.">
        <DirectionProvider direction="rtl">
          <div dir="rtl" style={{ inlineSize: "min(100%, 560px)" }}>
            <Carousel aria-label="التقارير" labels={ARABIC_WORDS}>
              <CarouselContent>
                {ARABIC.map((name) => (
                  <CarouselItem key={name}>
                    <Slide>{name}</Slide>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
          </div>
        </DirectionProvider>
      </Block>
      <Block title="Two at a time" description="A slide is as wide as the host says. A line of the host's own takes a row under the slides.">
        <Stage>
          <Carousel aria-label="Exports" opts={{ align: "start", slidesToScroll: 2 }}>
            <CarouselContent>
              {REPORTS.slice(0, 4).map((name) => (
                <CarouselItem key={name} style={{ flexBasis: "50%" }}>
                  <Slide>{name}</Slide>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
            <p style={{ marginBlockStart: "var(--fui-space-3)", color: "var(--muted-foreground)", fontSize: "var(--fui-text-xs)", textAlign: "center" }}>Four exports, the last one today</p>
          </Carousel>
        </Stage>
      </Block>
      <Block title="Controls in a slide" description="The arrows move the caret in the field and the choice in the group, not the slide.">
        <Stage>
          <Carousel aria-label="Onboarding">
            <CarouselContent>
              <CarouselItem>
                <Slide>
                  <label htmlFor="carousel-workspace">Name the workspace</label>
                  <Input defaultValue="Harbour" id="carousel-workspace" />
                </Slide>
              </CarouselItem>
              <CarouselItem>
                <Slide>
                  Send the summary
                  <ToggleGroup aria-label="Send the summary" defaultValue={["day"]}>
                    <ToggleGroupItem value="day">Every day</ToggleGroupItem>
                    <ToggleGroupItem value="week">Every week</ToggleGroupItem>
                  </ToggleGroup>
                </Slide>
              </CarouselItem>
              <CarouselItem>
                <Slide>Connect a mailbox</Slide>
              </CarouselItem>
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </Stage>
      </Block>
    </Page>
  );
}

export const Pieces: Story = { render: () => <Bench /> };
