"use client";

import { useState } from "react";
import Image from "next/image";
import { Bot, Download, RotateCcw } from "lucide-react";
import {
  AudioPlayer,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Calendar,
  Checkbox,
  CodePanel,
  IconButton,
  Label,
  NativeSelect,
  NumberTicker,
  Progress,
  SeriesChart,
  Slider,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  type DateRange,
} from "@fabrials/ui";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { ChatMessage, CopyMessageAction, MessageActions, SuggestionChips, ToolCall } from "@fabrials/ai-ui";
import { PORTRAITS } from "@/components/examples/fixtures";
import { landscape, lights, type Light } from "./landscape";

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
            <Label className="fui-choice">
              <Switch checked={birds} onCheckedChange={setBirds} />
              Show birds
            </Label>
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
  <Label className="fui-choice">
    <Switch defaultChecked={${birds}} />
    Show birds
  </Label>
</>`}
      />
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
          <span>{data[0].date} – {data[days - 1].day}</span>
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
        <h2>
          <Bot aria-hidden size={18} />
          Gallery assistant
        </h2>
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
    </div>
  );
}

const team = [
  { name: "Ana Soto", face: PORTRAITS.ana, role: "Editor" },
  { name: "Rafael Liu", face: PORTRAITS.rafael, role: "Viewer" },
  { name: "Lena Bell", face: PORTRAITS.lena, role: "Editor" },
];

function Sharing() {
  const [range, setRange] = useState<DateRange | undefined>({ from: new Date(2026, 5, 15), to: new Date(2026, 5, 21) });
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return (
    <div className="landing-stack">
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
      <section className="landing-calendar">
        <h2>Exhibition dates</h2>
        <Calendar mode="range" locale="en-US" today={new Date(2026, 5, 9)} selected={range} onSelect={setRange} />
        <output>
          {range?.from && range.to ? `${date.format(range.from)} – ${date.format(range.to)}` : "Choose an end date"}
        </output>
      </section>
    </div>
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
      <section className="landing-pad">
        <div className="landing-row">
          <h2>Launch checklist</h2>
          <Badge tone={complete ? "success" : "warning"} dot>
            {complete ? "Complete" : `${count} of ${tasks.length}`}
          </Badge>
        </div>
        <Progress
          aria-label="Launch progress"
          value={count}
          max={tasks.length}
          steps={tasks.length}
          tone={complete ? "success" : "info"}
        />
        {tasks.map((task, index) => (
          <Label className="fui-choice" key={task}>
            <Checkbox
              checked={done[index]}
              onCheckedChange={(checked) => setDone(done.map((value, i) => (index === i ? checked : value)))}
            />
            <span>{task}</span>
          </Label>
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
      <Sharing />
      <Release />
    </section>
  );
}
