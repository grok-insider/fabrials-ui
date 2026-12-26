"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { IntentLink as Link } from "@/components/intent-link";
import { ChartColumn, Check, Download, Gauge, Images, MessageSquare, RotateCcw } from "lucide-react";
import {
  AudioPlayer,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Calendar,
  Checkbox,
  CodePanel,
  CommandTrigger,
  IconButton,
  Label,
  NativeSelect,
  NumberTicker,
  Progress,
  RadioGroup,
  RadioGroupItem,
  SeriesChart,
  Slider,
  Sparkline,
  StatusDot,
  Switch,
  TextDiff,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type DateRange,
  formatDate,
  useCopy,
  useElementSize,
} from "@fabrials/ui";
import { buttonVariants } from "@fabrials/ui/button-variants";
import {
  ChatMessage,
  ContextMeter,
  CopyMessageAction,
  MessageActions,
  ProviderIcon,
  SuggestionChips,
  ToolCall,
} from "@fabrials/ai-ui";
import { PORTRAITS } from "@/components/examples/fixtures";
import { useOpenSearch } from "@/components/site-providers";
import { inks, landscape, lights, type Light } from "./landscape";
import { PosterStudio } from "./poster-studio";

function Palette({ light }: { light: Light }) {
  const [picked, setPicked] = useState("");
  const { copy, status } = useCopy();
  const [sky, , haze, far, rock, shade, ink] = inks[light];
  return (
    <section className="landing-pad landing-palette">
      <div className="landing-row">
        <h2>{light} palette</h2>
        <span className="landing-copy" role="status">
          {status === "copied" ? `Copied ${picked}` : status === "failed" ? `Copy manually: ${picked}` : "Copy a color"}
        </span>
      </div>
      <div className="landing-swatches">
        {[sky, haze, far, rock, shade, ink].map((color) => (
          <Tooltip key={color}>
            <TooltipTrigger
              render={<Button variant="ghost" />}
              style={{ backgroundColor: color }}
              aria-label={`Copy ${color}`}
              onClick={() => {
                setPicked(color);
                void copy(color);
              }}
            />
            <TooltipContent>{color}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </section>
  );
}

function CaptionReview({ time }: { time: string }) {
  const [accepted, setAccepted] = useState(false);
  const before = "A boat crosses a lake.";
  const after = `A sailboat crosses a mountain lake ${time}.`;
  return (
    <section className="landing-pad">
      <div className="landing-row">
        <h2>Caption review</h2>
        <Button size="sm" variant="secondary" onClick={() => setAccepted(!accepted)}>
          {accepted ? <RotateCcw aria-hidden /> : <Check aria-hidden />}
          {accepted ? "Undo" : "Accept"}
        </Button>
      </div>
      {accepted ? <span>{after}</span> : <TextDiff before={before} after={after} locale="en" />}
    </section>
  );
}

function LandscapeEditor() {
  const [light, setLight] = useState<Light>("Dawn");
  const [height, setHeight] = useState(78);
  const [birds, setBirds] = useState(true);
  const picture = landscape(light, height, birds);
  const time = light === "Day" ? "in daylight" : `at ${light.toLowerCase()}`;

  return (
    <div className="landing-stack">
      <section className="landing-editor" aria-label="Landscape editor">
        <Image
          src={picture}
          alt={`A sailboat on a mountain lake ${time}${birds ? ", with birds overhead" : ""}`}
          width={1200}
          height={540}
          unoptimized
          loading="eager"
        />
        <div className="landing-pad">
          <div className="landing-row">
            <ToggleGroup
              aria-label="Light"
              size="sm"
              value={[light]}
              onValueChange={([next]) => {
                if (next) setLight(next as Light);
              }}
            >
              {lights.map((name) => (
                <ToggleGroupItem key={name} value={name}>
                  {name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <IconButton
              label="Reset"
              size="icon-sm"
              onClick={() => {
                setLight("Dawn");
                setHeight(78);
                setBirds(true);
              }}
            >
              <RotateCcw />
            </IconButton>
          </div>
          <Slider
            label="Sun height"
            unit="%"
            value={height}
            onValueChange={(value) => {
              if (typeof value === "number") setHeight(value);
            }}
            showValue
          />
          <div className="landing-row">
            <Switch label="Show birds" checked={birds} onCheckedChange={setBirds} />
            <a
              className={buttonVariants({ variant: "secondary", size: "sm" })}
              href={picture}
              download={`lake-${light.toLowerCase()}.svg`}
            >
              <Download aria-hidden />
              Download SVG
            </a>
          </div>
        </div>
      </section>
      <Palette key={light} light={light} />
      <CodePanel
        title="Landscape.tsx"
        language="tsx"
        code={`<>
  <Slider
    label="Sun height"
    defaultValue={${height}}
    unit="%"
    showValue
  />
  <Switch
    label="Show birds"
    defaultChecked={${birds}}
  />
</>`}
      />
      <CaptionReview time={time} />
    </div>
  );
}

const visits = [
  [112, 78],
  [145, 94],
  [128, 79],
  [107, 62],
  [156, 98],
  [195, 160],
  [183, 142],
  [143, 111],
  [186, 98],
  [197, 138],
  [148, 77],
  [165, 121],
  [201, 188],
  [234, 176],
  [159, 92],
  [135, 80],
  [145, 85],
  [191, 129],
  [203, 140],
  [287, 146],
  [256, 169],
  [191, 112],
  [172, 91],
  [204, 104],
  [178, 96],
  [245, 139],
  [306, 163],
  [269, 172],
].map(([desktop, mobile], index) => ({ day: index + 1, date: `Jun ${index + 1}`, desktop, mobile }));

const questions = [
  { id: "peak", label: "Busiest day?" },
  { id: "mobile", label: "Mobile share?" },
  { id: "average", label: "Daily average?" },
];

function GalleryTraffic() {
  const [days, setDays] = useState(14);
  const [question, setQuestion] = useState(questions[0]);
  const data = visits.slice(-days);
  const mobile = data.reduce((sum, row) => sum + row.mobile, 0);
  const total = data.reduce((sum, row) => sum + row.desktop + row.mobile, 0);
  const peak = data.reduce((a, b) => (a.desktop + a.mobile > b.desktop + b.mobile ? a : b));
  const answer =
    question.id === "peak"
      ? `${peak.date} was the busiest day, with ${peak.desktop + peak.mobile} views across both devices.`
      : question.id === "mobile"
        ? `Mobile accounted for ${Math.round((mobile / total) * 100)}% of views over the last ${days} days.`
        : `The gallery averaged ${Math.round(total / days)} views a day over the last ${days} days.`;

  return (
    <div className="landing-stack">
      <section className="landing-pad">
        <div className="landing-row">
          <h2>Gallery views</h2>
          <ToggleGroup
            aria-label="Reporting period"
            size="sm"
            value={[String(days)]}
            onValueChange={([next]) => {
              if (next) setDays(Number(next));
            }}
          >
            {[7, 14, 28].map((n) => (
              <ToggleGroupItem key={n} value={String(n)}>
                {n}d
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="landing-reading">
          <NumberTicker className="landing-total" value={total} locale="en-US" />
          <span>
            {data[0].date} – {data[days - 1].day}
          </span>
        </div>
        <SeriesChart
          caption={`Gallery views by device over ${days} days in June`}
          data={data}
          xKey="day"
          titleKey="date"
          series={[
            { key: "desktop", label: "Desktop" },
            { key: "mobile", label: "Mobile" },
          ]}
          height={180}
          stacked
        />
      </section>
      <section className="landing-pad">
        <h2>Gallery assistant</h2>
        <ChatMessage from="user">{question.label}</ChatMessage>
        <ToolCall
          name="get_gallery_views"
          state="done"
          input={{ days }}
          output={{ total, mobile, desktop: total - mobile, peak }}
        />
        <div aria-live="polite">
          <ChatMessage
            from="assistant"
            pinActions
            actions={
              <MessageActions>
                <CopyMessageAction text={answer} label="Copy answer" />
              </MessageActions>
            }
          >
            {answer}
          </ChatMessage>
        </div>
        <SuggestionChips items={questions} onSelect={setQuestion} />
      </section>
      <Sharing />
    </div>
  );
}

const team = [
  { name: "Ana Soto", face: PORTRAITS.ana, role: "Editor" },
  { name: "Rafael Liu", face: PORTRAITS.rafael, role: "Viewer" },
  { name: "Lena Bell", face: PORTRAITS.lena, role: "Editor" },
];

function Sharing() {
  return (
    <section className="landing-pad">
      <h2>Collection access</h2>
      {team.map(({ name, face, role }) => (
        <div className="landing-person" key={name}>
          <Avatar size="lg">
            <AvatarImage src={face} alt="" />
            <AvatarFallback>{name[0]}</AvatarFallback>
          </Avatar>
          <span>{name}</span>
          <NativeSelect aria-label={`Access for ${name}`} defaultValue={role}>
            <option>Viewer</option>
            <option>Editor</option>
            <option>No access</option>
          </NativeSelect>
        </div>
      ))}
    </section>
  );
}

const sessions = [
  {
    name: "Claude",
    color: "var(--chart-4)",
    history: [24, 28, 22, 38, 42, 33, 45, 37, 46, 52, 48],
    files: 32,
    messages: 22,
  },
  {
    name: "OpenAI",
    color: "var(--chart-2)",
    history: [18, 19, 28, 24, 30, 35, 29, 48, 43, 52, 61],
    files: 22,
    messages: 28,
  },
  {
    name: "Grok",
    color: "var(--chart-5)",
    history: [9, 15, 11, 24, 19, 20, 15, 28, 36, 27, 38],
    files: 19,
    messages: 14,
  },
].map(({ name, color, history, files, messages }) => {
  const parts = [
    { label: "Tools", value: 8000 },
    { label: "Files", value: files * 1000 },
    { label: "Messages", value: messages * 1000 },
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0) / 1000;
  return { name, color, parts, total, usage: [...history, total] };
});

function ModelSessions() {
  const [name, setName] = useState(sessions[0].name);
  const selected = sessions.find((session) => session.name === name)!;
  return (
    <section className="landing-pad">
      <h2>Model sessions</h2>
      <RadioGroup aria-label="Model session" value={name} onValueChange={(next) => setName(String(next))}>
        {sessions.map((session) => (
          <Label className="landing-model" key={session.name}>
            <ProviderIcon provider={session.name} size={22} />
            {session.name}
            <Sparkline color={session.color} data={session.usage} />
            <span className="landing-tokens">{session.total}k</span>
            <RadioGroupItem value={session.name} aria-label={session.name} />
          </Label>
        ))}
      </RadioGroup>
      <ContextMeter limit={80000} parts={selected.parts} />
    </section>
  );
}

function GalleryDocs() {
  const openSearch = useOpenSearch();
  return (
    <section className="landing-pad">
      <h2>Build this gallery</h2>
      <CommandTrigger label="Search docs" keys={["mod", "K"]} onClick={openSearch} />
      <nav className="landing-docs" aria-label="Featured components">
        <Link href="/docs/media-grid">
          <Images aria-hidden />
          Media grid
        </Link>
        <Link href="/docs/chat-composer">
          <MessageSquare aria-hidden />
          Chat composer
        </Link>
        <Link href="/docs/context-meter">
          <Gauge aria-hidden />
          Context meter
        </Link>
        <Link href="/docs/series-chart">
          <ChartColumn aria-hidden />
          Series chart
        </Link>
      </nav>
    </section>
  );
}

/** Two months side by side, with the room between them and the edge of the calendar. */
const TWO_MONTHS = 552;
const short = (day: Date) => formatDate(day, { format: { month: "short", day: "numeric" } });

function ExhibitionDates() {
  const [range, setRange] = useState<DateRange | undefined>({ from: new Date(2026, 5, 15), to: new Date(2026, 5, 21) });
  const { ref, width } = useElementSize<HTMLElement>();
  const months = width < TWO_MONTHS ? 1 : 2;
  return (
    <section className="landing-calendar" ref={ref} style={{ "--months": months } as CSSProperties}>
      <div className="landing-row">
        <h2>Exhibition dates</h2>
        <output className="landing-copy">
          {range?.from && range.to ? `${short(range.from)} – ${short(range.to)}` : "Choose an end date"}
        </output>
      </div>
      <Calendar
        mode="range"
        locale="en-US"
        today={new Date(2026, 5, 9)}
        numberOfMonths={months}
        selected={range}
        onSelect={setRange}
      />
    </section>
  );
}

const tasks = ["Select artwork", "Record intro", "Write image descriptions", "Publish collection"];

function Release() {
  const [done, setDone] = useState([true, true, false, false]);
  const count = done.filter(Boolean).length;
  const complete = count === tasks.length;
  return (
    <div className="landing-stack landing-release">
      <section className="landing-sound" aria-label="Gallery audio">
        <Image src="/media/chime.svg" alt="" width={720} height={480} unoptimized loading="eager" />
        <AudioPlayer src="/media/chime.webm" label="Exhibition chime" title="Exhibition chime" />
      </section>
      <ExhibitionDates />
      <section className="landing-pad">
        <div className="landing-row">
          <h2>Launch checklist</h2>
          {complete ? (
            <StatusDot label="Complete" size="sm" tone="success" />
          ) : (
            <span className="landing-copy">{`${count} of ${tasks.length}`}</span>
          )}
        </div>
        <Progress
          aria-label="Launch progress"
          value={count}
          max={tasks.length}
          steps={tasks.length}
          tone={complete ? "success" : "neutral"}
        />
        {tasks.map((task, index) => (
          <Checkbox
            key={task}
            label={task}
            checked={done[index]}
            onCheckedChange={(checked) => setDone(done.map((value, i) => (index === i ? checked : value)))}
          />
        ))}
      </section>
    </div>
  );
}

export function ComponentPreview() {
  return (
    <section className="landing-showcase" aria-label="Interactive examples">
      <LandscapeEditor />
      <GalleryTraffic />
      <div className="landing-stack">
        <ModelSessions />
        <PosterStudio />
        <GalleryDocs />
      </div>
      <Release />
    </section>
  );
}
