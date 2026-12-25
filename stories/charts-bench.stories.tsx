import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SeriesChart, type SeriesChartProps } from "@fabrials/ui";
import { Block, Frame, Page } from "./story-frame";

const meta = {
  title: "Tests/Charts",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Rows = SeriesChartProps["data"];

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const day = (index: number) => ({ day: `${14 + index} Sep`, date: `${WEEKDAYS[index % 7]} ${14 + index} September` });

const requests: Rows = [1204, 1180, 1342, 1410, 1288, 402, 0, 1390, 1462, 1520, null, 1608, 498, 450].map((value, index) => ({ ...day(index), requests: value }));

const providers: Rows = [
  [420, 260, 90],
  [380, 300, 120],
  [510, 240, 140],
  [560, 310, 0],
  [470, 280, 110],
  [160, 90, 20],
  [120, 60, null],
  [540, 330, 160],
  [600, 290, 180],
  [580, 360, 170],
  [0, 340, 150],
  [640, 380, 210],
  [210, 120, 40],
  [180, 100, 30],
].map(([harbour, lantern, quartz], index) => ({ ...day(index), harbour, lantern, quartz }));

const PROVIDERS = [
  { key: "harbour", label: "Harbour" },
  { key: "lantern", label: "Lantern" },
  { key: "quartz", label: "Quartz" },
];

const months: Rows = (
  [
    ["Apr", 42, 50, 8.5],
    ["May", 47, 50, -3.25],
    ["Jun", 53, 60, 12],
    ["Jul", 58, 60, -9.75],
    ["Aug", 39, 60, 0],
    ["Sep", 61, 75, 6.5],
  ] as const
).map(([month, used, plan, change], index) => ({ month, used, plan, change, token: 0.0001 + index * 0.00013 }));

const plans: Rows = [
  [12, 14.5, 38, 31],
  [15, 14.5, 38, 33],
  [15, 16, 46, 33],
  [9, 16, 46, 36],
  [18, 17.5, 41, 36],
  [18, 17.5, 52, 38],
].map(([starter, starterAll, team, teamAll], index) => ({ week: `W${34 + index}`, starter, starterAll, team, teamAll }));

const followers: Rows = [220, 260, 310, null, null, 280, null, 340, 390, 360, null, null, 410, 430].map((value, index) => ({
  ...day(index),
  followers: value,
  following: 120 + index * 6,
}));

const SIX = Array.from({ length: 6 }, (_, index) => ({ key: `s${index}`, label: `Series ${index + 1}` }));
const weeks: Rows = Array.from({ length: 8 }, (_, week) => ({
  week: `W${32 + week}`,
  ...Object.fromEntries(SIX.map(({ key }, index) => [key, 90 - index * 14 + ((week * (index + 3) * 7) % 23)])),
}));

/** A year of days in three series, the same on every run. */
const year: Rows = Array.from({ length: 365 }, (_, index) => {
  const wave = (size: number, period: number, seed: number) => Math.round(size * (1.4 + Math.sin(index / period) + ((index * seed) % 17) / 24));
  return {
    day: new Date(Date.UTC(2025, 9, 1 + index)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
    harbour: wave(320, 29, 7),
    lantern: wave(210, 41, 11),
    quartz: wave(120, 23, 5),
  };
});

const ARABIC_DAYS = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];
const arabic: Rows = [1204, 1310, 980, 1475, 1530, 610, 420].map((value, index) => ({
  day: `${14 + index} سبتمبر`,
  date: `${ARABIC_DAYS[index]} ${14 + index} سبتمبر`,
  requests: value,
  errors: 40 + index * 9,
}));

const german: Rows = [1204.5, 11310.25, 9800, 14750.75, 15300, 6100, 4200].map((value, index) => ({ day: `${14 + index}. Sept.`, own: value, shared: Math.round(value / 4) }));

function Pair({ children }: { children: ReactNode }) {
  return <div style={{ display: "grid", gap: "var(--fui-space-4)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 26rem), 1fr))" }}>{children}</div>;
}

function FormsPage() {
  return (
    <Page
      wide
      title="Charts"
      description="Every form of a plot with fixed data. The pointer, or the arrows once a plot has focus, moves the crosshair; Escape lets it go. A key of the legend shows its series by itself, and brings the others back."
    >
      <Block title="Bars">
        <Pair>
          <Frame>
            <SeriesChart caption="Requests per day" data={requests} height={240} series={[{ key: "requests", label: "Requests" }]} titleKey="date" xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart caption="Requests per day by provider" data={providers} height={208} series={PROVIDERS} stacked titleKey="date" xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart
              caption="Requests used of the plan by month, in thousands"
              data={months}
              height={208}
              series={[
                { key: "used", label: "Used" },
                { key: "plan", label: "Plan" },
              ]}
              xKey="month"
              yFormat={(value) => `${value}k`}
            />
          </Frame>
          <Frame>
            <SeriesChart
              caption="Change of the monthly cost"
              data={months}
              height={240}
              series={[{ key: "change", label: "Change" }]}
              xKey="month"
              yFormat={(value) => `${value < 0 ? "−" : ""}$${Math.abs(value).toFixed(2)}`}
            />
          </Frame>
        </Pair>
      </Block>
      <Block title="Lines">
        <Pair>
          <Frame>
            <SeriesChart caption="Requests per day by provider, as lines" data={providers} height={208} kind="line" series={PROVIDERS} titleKey="date" xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart
              caption="Weekly cost of two plans, yours and everyone's"
              data={plans}
              height={208}
              kind="line"
              lineType="step"
              series={[
                { key: "starter", label: "Starter, yours", color: "var(--chart-1)" },
                { key: "starterAll", label: "Starter, everyone", color: "var(--chart-1)", dashed: true },
                { key: "team", label: "Team, yours", color: "var(--chart-4)" },
                { key: "teamAll", label: "Team, everyone", color: "var(--chart-4)", dashed: true },
              ]}
              xKey="week"
              yFormat={(value) => `$${value}`}
            />
          </Frame>
          <Frame>
            <SeriesChart
              caption="Followers by day, with days nobody counted"
              data={followers}
              height={208}
              kind="line"
              lineType="monotone"
              series={[
                { key: "followers", label: "Followers" },
                { key: "following", label: "Following" },
              ]}
              titleKey="date"
              xKey="day"
            />
          </Frame>
          <Frame>
            <SeriesChart caption="Six series by week" data={weeks} height={208} kind="line" series={SIX} xKey="week" />
          </Frame>
        </Pair>
      </Block>
      <Block title="A year of days" description="365 points in three series.">
        <Pair>
          <Frame>
            <SeriesChart caption="A year of requests, as lines" data={year} height={208} kind="line" series={PROVIDERS} xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart caption="A year of requests, as stacked bars" data={year} height={208} series={PROVIDERS} stacked xKey="day" />
          </Frame>
        </Pair>
      </Block>
      <Block title="Little or nothing">
        <Pair>
          <Frame>
            <SeriesChart caption="One day as a bar" data={requests.slice(0, 1)} height={176} series={[{ key: "requests", label: "Requests" }]} titleKey="date" xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart caption="One day as a point" data={requests.slice(0, 1)} height={176} kind="line" series={[{ key: "requests", label: "Requests" }]} titleKey="date" xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart caption="No days" data={[]} height={176} labels={{ empty: "No requests in this period." }} series={[{ key: "requests", label: "Requests" }]} xKey="day" />
          </Frame>
          <Frame>
            <SeriesChart caption="Cost of a token" data={months} height={176} kind="line" series={[{ key: "token", label: "Cost" }]} xKey="month" />
          </Frame>
        </Pair>
      </Block>
      <Block title="Other languages" description="The scale reads from left to right in every one, and a long name goes on in another line of the tip.">
        <Pair>
          <Frame dir="rtl">
            <SeriesChart
              caption="الطلبات والأخطاء حسب اليوم"
              data={arabic}
              height={208}
              labels={{ label: "اليوم", noValue: "لا قيمة", total: "المجموع" }}
              locale="ar-EG"
              series={[
                { key: "requests", label: "الطلبات" },
                { key: "errors", label: "الأخطاء" },
              ]}
              stacked
              titleKey="date"
              xKey="day"
            />
          </Frame>
          <Frame>
            <SeriesChart
              caption="Kosten je Tag nach Umgebung"
              data={german}
              height={208}
              labels={{ label: "Tag", noValue: "Kein Wert", total: "Gesamtkosten" }}
              locale="de"
              series={[
                { key: "own", label: "Eigene Entwicklungsumgebungen" },
                { key: "shared", label: "Gemeinsam genutzte Bereitstellungsumgebungen" },
              ]}
              stacked
              xKey="day"
            />
          </Frame>
        </Pair>
      </Block>
    </Page>
  );
}

export const Forms: Story = { render: () => <FormsPage /> };
