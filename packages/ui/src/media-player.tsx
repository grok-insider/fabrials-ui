"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Captions, Maximize2, Minimize2, Pause, PictureInPicture2, Play } from "lucide-react";
import { IconKey } from "./icon-key";
import { useLabels } from "./labels";
import { mayAnimate } from "./media-logic";
import { PlayerBar, PlayerProblem, SoundFrame, usePlayer, type AudioPlayerProps, type PlayerLabels } from "./player-frame";
import { prefersReducedMotion, useReducedMotion } from "./reduced-motion";
import { classes } from "./shared";
import { Spinner } from "./spinner";
import { useHydrated } from "./use-hydrated";
import { clamp } from "./zoom-logic";

export type { AudioPlayerProps, PlayerLabels };

export type VideoTrack = { src: string; srcLang: string; label: string; kind?: "captions" | "subtitles"; default?: boolean };

export type VideoPlayerProps = Omit<ComponentProps<"video">, "controls" | "children" | "className" | "style" | "onClick" | "onDoubleClick"> & {
  src: string;
  /** The video's name for assistive technology (its title, or what it shows). */
  label: string;
  poster?: string;
  /** Captions and subtitles (WebVTT). C turns the first on and off. */
  tracks?: VideoTrack[];
  /** Start playing when it mounts (a viewer opened by a click), unless the person asked for less motion. */
  autoPlay?: boolean;
  labels?: Partial<PlayerLabels>;
  className?: string;
  style?: CSSProperties;
};

/** How long the controls stay after the last sign of a hand. */
const IDLE_MS = 2500;

/**
 * A video with our controls over the browser's element. At first there is the picture and one key; from then on a plate at its foot
 * with play, the line of time and what has arrived, the clock, volume, speed, captions, picture in picture and full screen, which
 * rests while the video plays. Space or K, J and L, the arrows, M, F, C, < and >, Home, End and the digits work wherever the focus
 * is in it. One thing at a time is heard on a page.
 */
export function VideoPlayer({ src, label, poster, tracks, autoPlay = false, labels, className, style, width, height, ref, ...props }: VideoPlayerProps) {
  const player = usePlayer("video", { label, labels, muted: props.muted, ref });
  const { state, text, run, media, frame, problem } = player;
  const [awake, setAwake] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The finger that brings the controls back does only that.
  const waking = useRef(false);
  const canPip = useHydrated() && document.pictureInPictureEnabled;
  const resting = state.playing && !awake;
  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setAwake(false), IDLE_MS);
  }, []);
  useEffect(() => () => clearTimeout(idle.current), []);
  useEffect(() => {
    if (autoPlay && !prefersReducedMotion()) void media.current?.play().catch(() => {});
  }, [autoPlay, media]);
  useEffect(() => {
    const change = () => setFullscreen(document.fullscreenElement === frame.ref.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [frame.ref]);
  const ratio = width && height ? Number(width) / Number(height) : 16 / 9;
  return (
    <div
      {...frame}
      className={classes("dark", "fui-player", "fui-video-player", className)}
      data-theme="dark"
      style={{ ...style, "--fui-aspect-ratio": String(clamp(ratio, 0.5, 2.4)) } as CSSProperties}
      data-resting={resting ? "" : undefined}
      data-fullscreen={fullscreen ? "" : undefined}
      onKeyDown={(event) => {
        wake();
        frame.onKeyDown(event);
      }}
      onPointerDown={(event) => {
        waking.current = resting && event.pointerType === "touch";
        wake();
      }}
      onPointerMove={wake}
      onFocus={wake}
    >
      <video
        preload="metadata"
        {...props}
        ref={player.attach}
        src={src}
        poster={poster}
        width={width}
        height={height}
        playsInline
        className="fui-video-player-video"
        onClick={() => {
          if (!waking.current) run({ type: "toggle" });
        }}
        onDoubleClick={() => run({ type: "fullscreen" })}
      >
        {tracks?.map((track) => (
          <track key={track.src} src={track.src} srcLang={track.srcLang} label={track.label} kind={track.kind ?? "captions"} default={track.default} />
        ))}
      </video>
      {problem ? (
        <PlayerProblem player={player} src={src} />
      ) : state.started ? (
        <PlayerBar player={player}>
          {tracks?.length ? (
            <IconKey size="icon-sm" label={text.captions} aria-pressed={state.captions} onClick={() => run({ type: "captions" })}>
              <Captions aria-hidden="true" />
            </IconKey>
          ) : null}
          {canPip ? (
            <IconKey
              size="icon-sm"
              label={text.pictureInPicture}
              className="fui-player-pip"
              onClick={() => {
                if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
                else void media.current?.requestPictureInPicture().catch(() => {});
              }}
            >
              <PictureInPicture2 aria-hidden="true" />
            </IconKey>
          ) : null}
          <IconKey size="icon-sm" label={fullscreen ? text.exitFullscreen : text.fullscreen} onClick={() => run({ type: "fullscreen" })}>
            {fullscreen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
          </IconKey>
        </PlayerBar>
      ) : (
        <IconKey
          label={text.play}
          className="fui-player-start"
          onClick={() => {
            // The key goes as the video starts, and the keyboard stays with the player.
            player.focus();
            run({ type: "toggle" });
          }}
        >
          <Play aria-hidden="true" fill="currentColor" />
        </IconKey>
      )}
      {state.waiting ? (
        <span className="fui-player-waiting" aria-hidden="true">
          <Spinner aria-hidden />
        </span>
      ) : null}
    </div>
  );
}

/**
 * A recording in one row: play, the line of time and what has arrived, the clock, volume and speed, with the keys of the video.
 * It has no frame of its own and takes the width it is given.
 */
export function AudioPlayer(props: AudioPlayerProps) {
  return <SoundFrame {...props} />;
}

export type AnimatedImageProps = {
  src: string;
  alt: string;
  /** `video`: an MP4 or WebM that loops without sound (how most sites send a GIF). `image`: a GIF, APNG or animated WebP. */
  type?: "image" | "video";
  /** A still frame for the paused state. Without one, a GIF's first frame is drawn. */
  poster?: string;
  width?: number;
  height?: number;
  /** The corner tag ("GIF"). `null` hides it. */
  badge?: ReactNode | null;
  playLabel?: string;
  pauseLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const ANIMATION_LABELS = { play: "Play animation", pause: "Pause animation" };

/**
 * An animation that moves only while at least half of it is on screen, the tab is in front and motion is allowed, with a
 * pause button that always works (WCAG 2.2.2). Under reduced motion it starts still; a person who presses play gets it
 * until it leaves the screen.
 */
export function AnimatedImage({
  src,
  alt,
  type = "video",
  poster,
  width,
  height,
  badge = "GIF",
  playLabel,
  pauseLabel,
  className,
  style,
}: AnimatedImageProps) {
  const text = useLabels("animatedImage", ANIMATION_LABELS, { play: playLabel, pause: pauseLabel });
  const reducedMotion = useReducedMotion();
  const host = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const still = useRef<HTMLCanvasElement | null>(null);
  const [moving, setMoving] = useState(false);
  const [drawn, setDrawn] = useState(false);
  // What the person asked for with the key, until the animation leaves the screen.
  const wish = useRef<"play" | "pause" | null>(null);

  const apply = useCallback((on: boolean) => {
    setMoving(on);
    const element = video.current;
    if (!element) return;
    if (on) void element.play().catch(() => setMoving(false));
    else element.pause();
  }, []);

  useEffect(() => {
    const node = host.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let visibleRatio = 0;
    const evaluate = () => {
      if (visibleRatio < 0.5) wish.current = null;
      const may = mayAnimate({ visibleRatio, tabHidden: document.hidden, reducedMotion: reducedMotion && wish.current !== "play" });
      apply(may && wish.current !== "pause");
    };
    const seen = new IntersectionObserver(
      (entries) => {
        visibleRatio = entries.at(-1)?.intersectionRatio ?? 0;
        evaluate();
      },
      { threshold: [0, 0.5, 1] },
    );
    seen.observe(node);
    document.addEventListener("visibilitychange", evaluate);
    return () => {
      seen.disconnect();
      document.removeEventListener("visibilitychange", evaluate);
    };
  }, [apply, reducedMotion]);

  // A GIF without a poster: its first frame, drawn once it loads (a canvas draws an animated image's first frame).
  const drawFirstFrame = (image: HTMLImageElement) => {
    const canvas = still.current;
    if (!canvas || poster || drawn) return;
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    try {
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      setDrawn(true);
    } catch {
      // A cross-origin image without CORS still draws (the canvas is only tainted); anything else keeps the image.
    }
  };

  const ratio = width && height ? `${width} / ${height}` : undefined;
  return (
    <div
      ref={host}
      className={classes("fui-animated-image", className)}
      style={{ ...style, "--fui-aspect-ratio": ratio } as CSSProperties}
      data-moving={moving ? "" : undefined}
      data-type={type}
    >
      <span className="fui-animated-image-frame" role="img" aria-label={alt}>
        {type === "video" ? (
          <video ref={video} src={src} poster={poster} muted loop playsInline preload="metadata" aria-hidden="true" width={width} height={height} className="fui-animated-image-media" />
        ) : (
          <>
            <img
              src={src}
              alt=""
              width={width}
              height={height}
              className="fui-animated-image-media"
              data-hidden={!moving && (poster || drawn) ? "" : undefined}
              onLoad={(event) => drawFirstFrame(event.currentTarget)}
            />
            {poster ? (
              <img src={poster} alt="" className="fui-animated-image-still" data-hidden={moving ? "" : undefined} />
            ) : (
              <canvas ref={still} aria-hidden="true" className="fui-animated-image-still" data-hidden={moving || !drawn ? "" : undefined} />
            )}
          </>
        )}
      </span>
      {badge !== null ? (
        <span className="fui-animated-image-badge" aria-hidden="true">
          {badge}
        </span>
      ) : null}
      <IconKey
        size="icon-sm"
        label={moving ? text.pause : text.play}
        className="fui-animated-image-toggle"
        onClick={() => {
          wish.current = moving ? "pause" : "play";
          apply(!moving);
        }}
      >
        {moving ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </IconKey>
    </div>
  );
}
