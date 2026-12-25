"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ClipboardCopy, Download } from "lucide-react";
import {
  Announcer,
  ariaKeyshortcuts,
  Button,
  DirectionProvider,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  ErrorBoundary,
  Field,
  formatCount,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Kbd,
  KbdGroup,
  LabelsProvider,
  MultiSelect,
  plural,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  RelativeTime,
  Slider,
  speakableText,
  speechChunks,
  subscribeTick,
  Switch,
  ThemeProvider,
  ThemeSwitcher,
  ToggleGroup,
  ToggleGroupItem,
  useAnnounce,
  useElementSize,
  useHotkeys,
  useIsMobile,
  useReducedMotion,
  useResolvedTokens,
  useSpeech,
  useTheme,
} from "@fabrials/ui";
import { copyImage, downloadFile, fileStem, serializeSvg, svgToPng } from "@fabrials/ui/export";
import { Frame } from "@/components/demo-frame";

function HotkeysDemo() {
  const [last, setLast] = useState("Nothing pressed yet.");
  const panel = useRef<HTMLDivElement>(null);
  useHotkeys(
    {
      "1": () => setLast("The first answer is chosen."),
      "2": () => setLast("The second answer is chosen."),
      "mod+k": { handler: () => setLast("The search would open here."), whenTyping: true },
    },
    { scope: panel },
  );
  return (
    <Frame width="field">
      <div aria-label="Question" className="grid gap-4 rounded-plate bg-card p-5 text-sm" ref={panel} role="group" tabIndex={0}>
        <p>Focus this panel, then press a key.</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2">
          <span>
            <Kbd>1</Kbd> First answer
          </span>
          <span>
            <Kbd>2</Kbd> Second answer
          </span>
        </p>
        <Button aria-keyshortcuts={ariaKeyshortcuts("mod+k")} className="justify-self-start" size="sm" variant="outline">
          Search
          <KbdGroup>
            <Kbd mod />
            <Kbd>K</Kbd>
          </KbdGroup>
        </Button>
        <p className="text-muted-foreground" role="status">
          {last}
        </p>
      </div>
    </Frame>
  );
}

function Drawing({ broken }: { broken: boolean }) {
  if (broken) throw new Error("The drawing has no series.");
  return <p className="rounded-plate bg-card p-5 text-sm">A drawing of three series.</p>;
}

function ErrorBoundaryDemo() {
  const [broken, setBroken] = useState(false);
  return (
    <Frame width="field">
      <ErrorBoundary onReset={() => setBroken(false)} resetKey={broken}>
        <Drawing broken={broken} />
      </ErrorBoundary>
      <Button className="justify-self-start" disabled={broken} onClick={() => setBroken(true)} size="sm" variant="outline">
        Break the drawing
      </Button>
    </Frame>
  );
}

const WEEKS = [12, 20, 9, 26, 17];

function ExportDemo() {
  const drawing = useRef<SVGSVGElement>(null);
  const [said, setSaid] = useState("");
  const name = fileStem("Sign-ups / Q3", "chart");
  const download = () => {
    downloadFile(`${name}.svg`, serializeSvg(drawing.current!, { background: "var(--card)" }), "image/svg+xml");
    setSaid(`Saved as ${name}.svg.`);
  };
  const copy = async () => {
    try {
      await copyImage(await svgToPng(drawing.current!, { scale: 2 }));
      setSaid("The picture is on the clipboard.");
    } catch {
      setSaid("This browser did not allow the clipboard.");
    }
  };
  return (
    <Frame width="field">
      <svg
        aria-label="Sign-ups over five weeks"
        className="w-full rounded-plate bg-card"
        ref={drawing}
        role="img"
        viewBox="-16 -16 256 72"
      >
        {WEEKS.map((height, index) => (
          <rect fill="var(--chart-1)" height={height} key={index} width="28" x={index * 49} y={40 - height} />
        ))}
      </svg>
      <div className="flex flex-wrap gap-2">
        <Button onClick={download} size="sm" variant="outline">
          <Download aria-hidden /> Download the SVG
        </Button>
        <Button onClick={copy} size="sm" variant="outline">
          <ClipboardCopy aria-hidden /> Copy as PNG
        </Button>
      </div>
      <p className="min-h-5 text-sm text-muted-foreground" role="status">
        {said}
      </p>
    </Frame>
  );
}

const TOKENS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6"] as const;

function ResolvedTokensDemo() {
  const { theme, colors } = useResolvedTokens(TOKENS);
  return (
    <Frame width="form">
      <p className="text-sm text-muted-foreground">The {theme} theme, as a canvas can paint it.</p>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5 text-xs">
        {TOKENS.map((name) => (
          <li className="grid gap-1" key={name}>
            <span aria-hidden className="h-10 rounded-sm" style={{ background: colors[name] }} />
            <code className="text-muted-foreground">{name}</code>
            <code>{colors[name]}</code>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

function Announcing() {
  const announce = useAnnounce();
  const [said, setSaid] = useState("Nothing yet.");
  return (
    <Frame width="fit">
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            announce("Draft saved");
            setSaid("“Draft saved”, once the sentence being read ends.");
          }}
          size="sm"
          variant="outline"
        >
          Save the draft
        </Button>
        <Button
          onClick={() => {
            announce("The connection was lost", { assertive: true });
            setSaid("“The connection was lost”, at once.");
          }}
          size="sm"
          variant="outline"
        >
          Lose the connection
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Said to a screen reader: {said}</p>
    </Frame>
  );
}

function ElementSizeDemo() {
  const [size, setSize] = useState(20);
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const phone = useIsMobile();
  return (
    <Frame width="form">
      <div className="grid h-36 max-w-full place-items-center rounded-plate bg-card" ref={ref} style={{ width: `${size}rem` }}>
        <p className="text-sm tabular-nums">
          {width} × {height} px
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          aria-label="Width of the box"
          onValueChange={([next]) => next && setSize(Number(next))}
          size="sm"
          value={[String(size)]}
        >
          {[12, 20, 28].map((rem) => (
            <ToggleGroupItem key={rem} value={String(rem)}>
              {rem} rem
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="text-sm text-muted-foreground">
          In a window {phone ? "under" : "of"} 768 px{phone ? "" : " or more"}
        </span>
      </div>
    </Frame>
  );
}

const SPANISH = {
  multiSelect: {
    placeholder: "Seleccionar un proveedor",
    more: (count: number, locale: Intl.LocalesArgument) => `y ${formatCount(count, locale)} más`,
    clear: (label: string) => `Quitar ${label}`,
  },
};

const PROVIDERS = [
  { value: "grok", label: "Grok" },
  { value: "claude", label: "Claude" },
  { value: "codex", label: "Codex" },
  { value: "nous", label: "Nous" },
];

function LabelsDemo() {
  const [locale, setLocale] = useState("en");
  const [providers, setProviders] = useState(["grok", "claude", "codex"]);
  const spanish = locale === "es";
  return (
    <Frame width="field">
      <ToggleGroup aria-label="Language" onValueChange={([next]) => next && setLocale(next)} value={[locale]}>
        <ToggleGroupItem value="en">English</ToggleGroupItem>
        <ToggleGroupItem value="es">Español</ToggleGroupItem>
      </ToggleGroup>
      <LabelsProvider labels={spanish ? SPANISH : undefined} locale={locale}>
        <MultiSelect
          id="providers"
          label={spanish ? "Proveedores" : "Providers"}
          onValueChange={setProviders}
          options={PROVIDERS}
          value={providers}
        />
        <p className="text-sm">
          {spanish
            ? plural(1204, { one: "{count} mensaje", other: "{count} mensajes" }, locale)
            : plural(1204, { one: "{count} message", other: "{count} messages" }, locale)}
          , <RelativeTime date="2026-09-27T11:57:00Z" now={Date.parse("2026-09-27T12:00:00Z")} timeZone="UTC" />
        </p>
      </LabelsProvider>
    </Frame>
  );
}

function ScopedTheme() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <>
      <p className="text-sm">This part is in the {resolvedTheme} theme, whatever the page is in.</p>
      <ThemeSwitcher className="justify-self-start" onValueChange={setTheme} value={theme} />
    </>
  );
}

function ThemeProviderDemo() {
  const part = useRef<HTMLDivElement>(null);
  return (
    <Frame width="field">
      <div className="grid gap-4 rounded-plate bg-card p-5 text-foreground" ref={part}>
        <ThemeProvider defaultTheme="light" storageKey="theme-of-one-part" target={part}>
          <ScopedTheme />
        </ThemeProvider>
      </div>
    </Frame>
  );
}

const ANSWER =
  "The harbour opens at six. Bring a warm coat: the wind comes off the water all morning, and the ferry waits for nobody.";

function SpeechDemo() {
  const speech = useSpeech({ lang: "en" });
  return (
    <Frame width="form">
      <ol className="grid list-decimal gap-1 ps-5 leading-relaxed">
        {speechChunks(speakableText(ANSWER), 70).map((piece) => (
          <li key={piece}>{piece}</li>
        ))}
      </ol>
      <Button
        className="justify-self-start"
        onClick={() => (speech.speaking ? speech.stop() : void speech.speak(speakableText(ANSWER)))}
        size="sm"
        variant="outline"
      >
        {speech.speaking ? "Stop" : "Read it aloud"}
      </Button>
    </Frame>
  );
}

// What a product that frosts its overlays sets, once per theme. The numbers are an example's.
const FROST = {
  "--fui-overlay-surface": "color-mix(in oklab, var(--popover) 72%, transparent)",
  "--fui-overlay-border": "color-mix(in oklab, var(--foreground) 16%, transparent)",
  "--fui-overlay-shadow": "0 18px 44px -20px oklch(0.45 0.09 255 / 35%)",
  "--fui-overlay-filter": "blur(20px) saturate(1.4)",
};

function OverlayTokensDemo() {
  const [frosted, setFrosted] = useState(false);
  // What floats is drawn at the end of the page, so the tokens go on its root, where a product's stylesheet has them.
  useEffect(() => {
    if (!frosted) return;
    const { style } = document.documentElement;
    for (const [name, value] of Object.entries(FROST)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(FROST)) style.removeProperty(name);
    };
  }, [frosted]);
  return (
    <Frame width="fit">
      <Switch checked={frosted} label="Four tokens of a product" onCheckedChange={setFrosted} />
      <div className="flex flex-wrap gap-2">
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Popover</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>This week</PopoverTitle>
            <p className="text-sm text-muted-foreground">Four sessions and one shared key.</p>
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>Menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Session</DropdownMenuLabel>
              <DropdownMenuItem>Rename</DropdownMenuItem>
              <DropdownMenuItem>End the session</DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <HoverCard>
          <HoverCardTrigger render={<Button variant="outline" />}>Hover card</HoverCardTrigger>
          <HoverCardContent className="text-sm">The key that shares this session.</HoverCardContent>
        </HoverCard>
      </div>
    </Frame>
  );
}

function MotionDemo() {
  const reduced = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => (running ? subscribeTick(1000, () => setSeconds((now) => now + 1)) : undefined), [running]);
  return (
    <Frame width="fit">
      <p className="text-sm">This reader asked for {reduced ? "less motion" : "the usual motion"}.</p>
      <div className="flex items-center gap-4">
        <Button onClick={() => setRunning(!running)} size="sm" variant="outline">
          {running ? "Stop the clock" : "Start the clock"}
        </Button>
        <span className="text-sm tabular-nums">{plural(seconds, { one: "{count} second", other: "{count} seconds" })}</span>
      </div>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  announcer: () => (
    <Announcer>
      <Announcing />
    </Announcer>
  ),
  direction: () => (
    <Frame width="field">
      <div dir="rtl" lang="ar">
        <DirectionProvider direction="rtl">
          <Field label="مستوى الصوت">
            <Slider defaultValue={40} showValue />
          </Field>
        </DirectionProvider>
      </div>
    </Frame>
  ),
  "element-size": () => <ElementSizeDemo />,
  "error-boundary": () => <ErrorBoundaryDemo />,
  export: () => <ExportDemo />,
  hotkeys: () => <HotkeysDemo />,
  labels: () => <LabelsDemo />,
  "motion-and-time": () => <MotionDemo />,
  "overlay-tokens": () => <OverlayTokensDemo />,
  "resolved-tokens": () => <ResolvedTokensDemo />,
  speech: () => <SpeechDemo />,
  "theme-provider": () => <ThemeProviderDemo />,
};
