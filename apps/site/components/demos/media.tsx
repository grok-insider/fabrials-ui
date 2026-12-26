"use client";

import { useState, type ReactNode } from "react";
import {
  AnimatedImage,
  AudioPlayer,
  Avatar,
  AvatarFallback,
  avatarInitials,
  FileThumb,
  ImageViewer,
  MediaGrid,
  VideoPlayer,
  ZoomPan,
} from "@fabrials/ui";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@fabrials/ui/carousel";
import { Frame } from "@/components/demo-frame";

const swatch =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#5b7fa8"/><circle cx="56" cy="24" r="12" fill="#e8eef5"/><path d="M0 80 L30 40 L52 64 L64 52 L80 72 V80Z" fill="#2c3e57"/></svg>',
  );

const fileRows = [
  { name: "landscape.png", mime: "image/png", src: swatch },
  { name: "report.pdf", mime: "application/pdf" },
  { name: "export.csv", mime: "text/csv" },
  { name: "voice-memo.m4a", mime: "audio/mp4" },
  { name: "backup.tar.gz", mime: "application/gzip" },
];

// Pictures drawn here: nothing comes from the network, and their size is what the viewer zooms to.
function scene(width: number, height: number, top: string, bottom: string, sun: string) {
  const horizon = Math.round(height * 0.62);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#s)"/><circle cx="${width * 0.72}" cy="${height * 0.3}" r="${Math.min(width, height) * 0.09}" fill="${sun}"/><path d="M0 ${horizon} C ${width * 0.3} ${horizon - 50} ${width * 0.6} ${horizon + 40} ${width} ${horizon - 10} V ${height} H 0 Z" fill="${top}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const POSTER = scene(1600, 900, "#0d1b2e", "#3d6e9c", "#e9d8a6");

const SCENES = [
  { src: scene(2400, 1500, "#0d1b2e", "#3d6e9c", "#e9d8a6"), alt: "A harbour at dusk" },
  { src: scene(1200, 1800, "#1b2a22", "#6f9a7c", "#f1e6c8"), alt: "Orchard terraces" },
  { src: scene(1600, 1600, "#2a1b26", "#9c6f86", "#f4d8c4"), alt: "A quarry lake" },
  { src: scene(3000, 1000, "#121826", "#5a6b8a", "#dfe6f2"), alt: "The field office" },
  { src: scene(2000, 1300, "#1e1a12", "#a08a5a", "#f6ecd2"), alt: "The yard at first light" },
];

function GalleryDemo({ count }: { count: number }) {
  const [index, setIndex] = useState<number | null>(null);
  const items = SCENES.slice(0, count);
  return (
    <Frame width="wide">
      <MediaGrid items={items} onOpen={setIndex} />
      <ImageViewer items={items} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)} label="Photos" />
    </Frame>
  );
}

const WEEK = [18, 26, 21, 34, 29, 12, 31, 24, 38, 27, 19, 33];

// Wider than the frame, so that it opens smaller than it is.
function Plan() {
  return (
    <svg aria-hidden="true" height={360} viewBox="0 0 600 180" width={1200}>
      <line stroke="var(--border)" x1="0" x2="600" y1="179" y2="179" />
      {WEEK.map((value, index) => (
        <rect fill="var(--brand)" height={value * 4} key={index} width={30} x={14 + index * 48} y={179 - value * 4} />
      ))}
    </svg>
  );
}

export const demos: Record<string, () => ReactNode> = {
  "animated-image": () => (
    <Frame>
      <div className="grid gap-4 sm:grid-cols-2">
        <AnimatedImage src="/media/loop.webm" alt="Colour drifting across a dusk sky" width={320} height={180} />
        <AnimatedImage src="/media/loop.gif" alt="Green copper light rippling" type="image" width={240} height={135} />
      </div>
    </Frame>
  ),
  "audio-player": () => (
    <Frame width="form">
      <AudioPlayer src="/media/chime.webm" label="Three-note chime" title="Three-note chime" />
    </Frame>
  ),
  avatar: () => (
    <Frame width="fit">
      <div className="flex items-center gap-3">
        <Avatar size="sm">
          <AvatarFallback>{avatarInitials("Ada Lovelace")}</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>{avatarInitials("nora@example.org")}</AvatarFallback>
        </Avatar>
        <Avatar size="lg">
          <AvatarFallback>{avatarInitials("Paul Kerr Jr")}</AvatarFallback>
        </Avatar>
      </div>
    </Frame>
  ),
  carousel: () => (
    <Frame>
      <Carousel aria-label="Citations">
        <CarouselContent>
          {["Usage report", "Account list", "Sync log"].map((item) => (
            <CarouselItem key={item}>
              <div className="rounded-plate bg-card p-6 text-sm">{item}</div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </Frame>
  ),
  "file-thumb": () => (
    <Frame width="fit">
      <ul className="grid gap-3">
        {fileRows.map((file) => (
          <li key={file.name} className="flex min-w-0 items-center gap-3 text-sm">
            <FileThumb filename={file.name} mime={file.mime} src={file.src} alt={file.src ? `${file.name} preview` : undefined} />
            <span className="truncate">{file.name}</span>
          </li>
        ))}
      </ul>
    </Frame>
  ),
  "image-viewer": () => <GalleryDemo count={3} />,
  "media-grid": () => <GalleryDemo count={5} />,
  "video-player": () => (
    <Frame width="wide">
      <VideoPlayer
        src="/media/harbour.webm"
        label="The harbour at dusk"
        poster={POSTER}
        width={640}
        height={360}
        tracks={[{ src: "/media/harbour.en.vtt", srcLang: "en", label: "English" }]}
      />
    </Frame>
  ),
  "zoom-pan": () => (
    <Frame width="wide">
      <ZoomPan label="Sessions per day" className="h-72 rounded-plate bg-card p-3">
        <Plan />
      </ZoomPan>
    </Frame>
  ),
};
