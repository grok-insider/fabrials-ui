"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Alert, AlertDescription, Button, Card, IconButton, StatusDot, ToggleGroup, ToggleGroupItem } from "@fabrials/ui";
import { CoffeeDemo } from "@/components/coffee-demo";
import { coffeeColumns, coffeeFacts, coffeeNote, coffeeRows } from "@/components/demo/coffee-rows";
import { Facts } from "@/components/playground/parts";
import { TourAgentPanel } from "@/components/tour-agent-panel";
import { Comparison } from "@/registry/components/comparison";
import { tourDuration, tourSnapshot } from "@/lib/coffee-tour";
import captions from "@/video/remotion/captions.json";
import timing from "@/video/remotion/timing.json";

/** One shop, twice: told in 53 seconds with the calls of its agent beside it, or to use, with its tools registered. */
export function HomeDemo() {
  const [mode, setMode] = useState("tour");
  return (
    <div className="@container grid gap-6">
      <ToggleGroup aria-label="Demo mode" value={[mode]} onValueChange={([next]) => next && setMode(next)}>
        <ToggleGroupItem value="tour">Narrated tour</ToggleGroupItem>
        <ToggleGroupItem value="free">Try it yourself</ToggleGroupItem>
      </ToggleGroup>
      {mode === "tour" ? <NarratedTour /> : <CoffeeDemo />}
    </div>
  );
}

const chapters = [
  { title: "A better morning", detail: "One task, and one page for a person and an agent." },
  { title: "Say what you need", detail: "A counter of 32 cm, accessories of 58 mm and two flat whites." },
  { title: "Compare the machines", detail: "Five of them, and one that meets all three needs." },
  { title: "Fill the cart", detail: "One machine, and a filter for the water." },
  { title: "Review it", detail: "A correction, and then your decision." },
].map((chapter, index) => ({
  ...chapter,
  start: timing.scenes[index]!.from / timing.fps,
  end: timing.scenes[index + 1]!.from / timing.fps,
}));

/** What the narration has changed in the shop. Drawn again at a cue, and not with every frame of the clock. */
const TourShop = memo(function TourShop({ compared, id, filter }: ReturnType<typeof tourSnapshot>) {
  const needs = compared ? { width: 32, fitting: "58 mm" } : null;
  return (
    <>
      <Comparison
        caption="Coffee machines"
        note={needs && coffeeNote(needs)}
        columns={coffeeColumns(needs, (product) => product.id === id && <StatusDot tone="success" label="Chosen" />)}
        rows={coffeeRows(needs)}
      />
      {id && (
        <Card aria-label="Your selection">
          <Facts facts={coffeeFacts(id, filter)} />
        </Card>
      )}
    </>
  );
});

function NarratedTour() {
  const media = useRef<HTMLAudioElement>(null);
  const bars = useRef<HTMLOListElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { compared, id, filter } = tourSnapshot(time);
  const finished = time >= tourDuration - 0.1;
  const index = Math.max(0, chapters.findLastIndex(({ start }) => time >= start));
  const chapter = chapters[index]!;
  const line =
    captions.find(({ start, end }) => time >= start && time < end) ??
    // Paused between two lines, the next one of the chapter, so that the place is never empty.
    (playing ? undefined : captions.find(({ start }) => start >= time && start < chapter.end));

  // The bars follow the sound in every frame, and what is written ten times a second.
  const show = useCallback((seconds: number) => {
    bars.current?.style.setProperty("--time", `${seconds}`);
    setTime(Math.min(Math.ceil(seconds * 10) / 10, tourDuration));
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const audio = media.current;
      if (audio) {
        if (audio.currentTime >= tourDuration) audio.pause();
        show(Math.min(audio.currentTime, tourDuration));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, show]);

  useEffect(() => {
    const audio = media.current;
    // Another player that starts on the page pauses the tour.
    const stop = ({ target }: Event) => {
      if (target instanceof HTMLMediaElement && target !== audio) audio?.pause();
    };
    document.addEventListener("play", stop, true);
    return () => {
      audio?.pause();
      document.removeEventListener("play", stop, true);
    };
  }, []);

  const seek = (seconds: number) => {
    if (media.current) media.current.currentTime = seconds;
    show(seconds);
  };
  const play = async () => {
    const audio = media.current;
    if (!audio) return;
    setError("");
    setLoading(true);
    try {
      if (audio.error) audio.load();
      if (finished) seek(0);
      await audio.play();
    } catch {
      setError("The narration could not start. Try again, or go through the chapters without sound.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <audio
        ref={media}
        src="/api/demo-media/landing-audio.m4a?v=1"
        preload="none"
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => show(tourDuration)}
        onError={() => {
          setPlaying(false);
          setError("The narration is not available now. Go through the chapters without sound.");
        }}
      />
      <Card className="grid gap-4">
        <p role="group" aria-label="Subtitles" className="m-0 min-h-7 text-lg">
          {time === 0
            ? "Press play to follow one task from what a person needs to what they choose."
            : finished
              ? "Now try the same shop yourself."
              : line?.text}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button loading={loading} onClick={() => (playing ? media.current?.pause() : void play())}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Pause" : finished ? "Play again" : time > 0 ? "Resume" : "Play the tour"}
          </Button>
          <IconButton
            label="Back to the start"
            onClick={() => {
              media.current?.pause();
              seek(0);
            }}
          >
            <RotateCcw />
          </IconButton>
          <IconButton label={muted ? "Turn the sound on" : "Turn the sound off"} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX /> : <Volume2 />}
          </IconButton>
          <span className="ms-auto text-xs text-muted-foreground tabular-nums">
            {Math.floor(time)} of {Math.ceil(tourDuration)} s
          </span>
          {/* A chapter is as tall as a finger needs, and its words end where the plate does. */}
          <ol ref={bars} aria-label="Chapters" className="m-0 -mb-2 flex w-full list-none gap-1 p-0">
            {chapters.map(({ title, start, end }, place) => (
              <li key={title} className="min-w-0 basis-0" style={{ flexGrow: end - start }}>
                <button
                  type="button"
                  aria-label={`Chapter ${place + 1}: ${title}`}
                  aria-current={place === index ? "step" : undefined}
                  className="grid min-h-11 w-full content-center gap-1.5 rounded-xs text-start text-xs text-muted-foreground hover:text-foreground aria-[current]:text-foreground"
                  onClick={(event) => {
                    const { left, width } = event.currentTarget.getBoundingClientRect();
                    // A press goes to its place in the chapter, and a key to the start of it.
                    seek(start + (event.detail ? (event.clientX - left) / width : 0) * (end - start));
                  }}
                >
                  <span className="h-1.5 overflow-hidden rounded-xs bg-fill-press forced-colors:outline">
                    <span
                      className="block h-full origin-left bg-brand-ink forced-colors:bg-[Highlight]"
                      style={{ transform: `scaleX(clamp(0, (var(--time, 0) - ${start}) / ${end - start}, 1))` }}
                    />
                  </span>
                  <span className="hidden truncate @2xl:block">{title}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {error && (
          <Alert tone="danger">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </Card>
      <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-6">
          <header>
            <h3 className="m-0 text-xl font-semibold">{chapter.title}</h3>
            <p className="m-0 mt-1 text-muted-foreground">
              Chapter {index + 1} of {chapters.length}. {chapter.detail}
            </p>
          </header>
          <TourShop compared={compared} id={id} filter={filter} />
        </div>
        <TourAgentPanel time={time} />
      </div>
    </>
  );
}
