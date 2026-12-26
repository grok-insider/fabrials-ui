"use client";

import type { ReactNode } from "react";
import {
  AnimatedImage,
  AudioPlayer,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  ClipButton,
  FileThumb,
  Image,
  LivePill,
  MediaGrid,
  RecorderPanel,
  SpeedToggle,
  StepControls,
  VideoPlayer,
  ZoomPan,
} from "@fabrials/ui";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@fabrials/ui/carousel";
import { HARBOUR, ORCHARD, PHOTO, QUARRY } from "@/components/examples/fixtures";
import { stillRecorder } from "@/components/examples/still-recorder";
import { NOOP, Small } from "./parts";

const face = (initials: string, size?: "sm" | "lg") => (
  <Avatar key={initials} size={size}>
    <AvatarFallback>{initials}</AvatarFallback>
  </Avatar>
);

export const specimens: Record<string, () => ReactNode> = {
  "animated-image": () => <AnimatedImage alt="" className="w-44" height={90} src={ORCHARD} type="image" width={160} />,
  "audio-player": () => (
    <Small at={0.8}>
      <AudioPlayer label="Three notes" preload="none" src="/media/chime.webm" title="Three notes" />
    </Small>
  ),
  avatar: () => (
    <div className="flex items-center gap-3">
      {face("AL", "sm")}
      {face("NK")}
      {face("PS", "lg")}
    </div>
  ),
  "avatar-group": () => (
    <AvatarGroup>
      {["AL", "NK", "PS"].map((initials) => face(initials))}
      <AvatarGroupCount>+4</AvatarGroupCount>
    </AvatarGroup>
  ),
  carousel: () => (
    <Carousel aria-label="Reports" className="w-full">
      <CarouselContent>
        {["Usage report", "Account list"].map((name) => (
          <CarouselItem key={name}>
            <p className="rounded-plate bg-card px-4 py-6 text-sm">{name}</p>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  ),
  "clip-button": () => (
    <div className="flex items-center gap-2">
      <ClipButton clip="harbour" />
      <SpeedToggle player={{ setSpeed: NOOP, speed: "slow", speeds: ["normal", "slow"] }} />
    </div>
  ),
  "file-thumb": () => (
    <div className="grid gap-3 text-sm">
      {[
        { name: "harbour.png", src: PHOTO },
        { name: "tides.pdf", src: undefined },
      ].map(({ name, src }) => (
        <p className="flex items-center gap-3" key={name}>
          <FileThumb filename={name} src={src} /> {name}
        </p>
      ))}
    </div>
  ),
  image: () => <Image alt="" caption="The harbour at dusk" className="w-44" ratio="16 / 9" src={HARBOUR} />,
  // The real one covers the page: its stage, the picture on it and the strip at the foot.
  "image-viewer": () => (
    <div className="dark grid w-40 gap-2 rounded-plate bg-background p-2">
      <Image alt="" ratio="16 / 9" src={HARBOUR} />
      <div className="flex justify-center gap-1">
        {[QUARRY, HARBOUR, ORCHARD].map((src) => (
          <span className={src === HARBOUR ? "w-6 border-b-2 border-foreground pb-0.5" : "w-6"} key={src}>
            <Image alt="" ratio={1} src={src} />
          </span>
        ))}
      </div>
    </div>
  ),
  "live-pill": () => <LivePill label="Listening" level={0.7} settled={8} state="listening" text="Move the review" />,
  "media-grid": () => (
    <MediaGrid
      className="w-44"
      items={[HARBOUR, ORCHARD, QUARRY, PHOTO, HARBOUR, ORCHARD, QUARRY].map((src) => ({ alt: "", src }))}
    />
  ),
  "recorder-panel": () => (
    <Small at={0.7}>
      <RecorderPanel onSubmit={NOOP} recorder={stillRecorder("recording")} />
    </Small>
  ),
  "step-controls": () => (
    <Small at={0.8}>
      <StepControls count={8} index={2} next={NOOP} previous={NOOP} toggle={NOOP} />
    </Small>
  ),
  "video-player": () => (
    <VideoPlayer
      className="w-48"
      height={640}
      label="An orchard"
      poster={ORCHARD}
      preload="none"
      src="/media/harbour.webm"
      width={1024}
    />
  ),
  "zoom-pan": () => (
    <ZoomPan className="w-44" label="Sessions per day">
      <svg className="block w-full" viewBox="0 0 176 64">
        {[24, 40, 30, 58, 46, 18, 50].map((height, index) => (
          <rect fill="var(--chart-1)" height={height} key={index} width="16" x={index * 25 + 5} y={64 - height} />
        ))}
      </svg>
    </ZoomPan>
  ),
};
